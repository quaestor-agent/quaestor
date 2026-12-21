import "server-only";

import { createPublicClient, erc20Abi, fallback, formatGwei, formatUnits, getAddress, http, parseAbi } from "viem";

import { baseChain } from "./chain";
import { exchangeOf } from "./exchanges";
import { usd } from "./format";
import { host } from "./host";
import type {
  ChainSnapshot,
  CorporateAction,
  FeedPoint,
  FeedReading,
  Holding,
  PoolReading,
  StockToken,
  TokenDetail,
} from "./types";

/** Coinbase's own list of its Tokenized Stocks on Base, with their price feeds and corporate actions. */
const ISSUER = "https://api.coinbase.com/v1/tokenized-stocks";
/** Prices of every token on Base, kept up to date by DefiLlama. */
const PRICES = "https://coins.llama.fi";
const HISTORY_ROUNDS = 72;
/** Trading pools on Base's DEXs, at most 30 tokens a request. */
const POOLS = "https://api.dexscreener.com/tokens/v1/base";
/** Below this a pool's price says nothing: one small trade moves it by percents. */
const SMALLEST_POOL_USD = 1_000;
/** Feeds for these tokens answer in 8 decimals. */
const FEED_DECIMALS = 8;
/** Addresses in one price request: 124 fit in the address, 247 do not. Two requests keep a reading inside the 50 outside calls Cloudflare allows. */
const PRICE_BATCH = 124;

const OWN_RPC = process.env.BASE_RPC_URL || undefined;
/** For public figures. A second node answers when the first does not. */
export const rpc = createPublicClient({
  chain: baseChain,
  transport: fallback([
    http(OWN_RPC, { timeout: 10_000, retryCount: 0 }),
    http("https://base-rpc.publicnode.com", { timeout: 10_000 }),
  ]),
});
/** For wallet balances. One node only: the Privacy page names everyone who receives an address. */
const walletRpc = createPublicClient({
  chain: baseChain,
  transport: http(OWN_RPC, { timeout: 10_000, retryCount: 5, retryDelay: 300 }),
});

const feedAbi = parseAbi([
  "function latestRoundData() view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)",
  "function getRoundData(uint80 roundId) view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)",
]);

/**
 * Keeps one copy of a reading for `ttl` ms and shares one request between
 * callers. On Cloudflare only callers within the same visit share it: a request
 * belongs to the visit that started it, and another visit waiting for it would
 * hang. If a refresh fails, the last copy is served for up to `maxStale` ms;
 * every reading carries its own timestamp, so its age stays visible.
 */
function cached<T>(ttl: number, maxStale: number, load: () => Promise<T>): () => Promise<T> {
  let value: T | undefined;
  let at = 0;
  const pending = new WeakMap<object, Promise<T>>();
  return async () => {
    if (value !== undefined && Date.now() - at < ttl) return value;
    const visit = host()?.ctx ?? pending;
    let request = pending.get(visit);
    if (!request) {
      request = load()
        .then((next) => {
          value = next;
          at = Date.now();
          return next;
        })
        .finally(() => pending.delete(visit));
      pending.set(visit, request);
    }
    try {
      return await request;
    } catch (error) {
      if (value !== undefined && Date.now() - at < maxStale) return value;
      throw error;
    }
  };
}

/**
 * Shares a reading between all copies of the site on Cloudflare, for sources that turn some of its
 * addresses away. Read again after `fresh` ms; if that fails, the last one serves for up to `kept` ms.
 * On plain Node.js there is nothing to share it with, and it only loads.
 */
/** On plain Node.js the last value stays in memory instead. */
const local = new Map<string, unknown>();

async function shared<T>(name: string, fresh: number, kept: number, load: (last?: T) => Promise<T>): Promise<T> {
  const cloud = host();
  const id = cloud?.env.STOCK?.idFromName("readings");
  if (!cloud || !id) return load(local.get(name) as T | undefined).then((value) => {
    local.set(name, value);
    return value;
  });
  const stock = cloud.env.STOCK!.get(id);
  // Older readings still sit under the bare names, in another shape.
  const key = `base ${name}`;
  const last = (await stock.read(key).catch(() => null)) as { value: T; made: number } | null;
  if (last && Date.now() - last.made < fresh) return last.value;
  try {
    const value = await load(last?.value);
    cloud.ctx.waitUntil(stock.write(key, { value, made: Date.now() }).catch(() => {}));
    return value;
  } catch (error) {
    if (!last || Date.now() - last.made > kept) throw error;
    console.error(name, "not read, the last one serves:", (error as Error).message);
    return last.value;
  }
}

async function getJson<T>(url: string): Promise<T> {
  const response = await fetch(url, { cache: "no-store", signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`${new URL(url).host} answered ${response.status}`);
  return response.json() as Promise<T>;
}

/**
 * When the RPC itself does not answer, a multicall reports one failure per
 * contract. Thrown here, so that "not read" is never kept as "nothing there".
 */
function answered<T extends readonly { status: "success" | "failure"; error?: Error }[]>(results: T): T {
  if (results.length && results.every((result) => result.status === "failure")) {
    const error = results[0].error ?? new Error("The RPC did not answer");
    console.error("multicall not answered", (error.cause as Error | undefined)?.message ?? error.message);
    throw error;
  }
  return results;
}

/** A missing, zero or unreadable price is null, never 0. */
function price(value: unknown): number | null {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

type Listed = {
  contract_address: string;
  symbol: string;
  name: string;
  decimals: number;
  total_supply?: number;
  multiplier?: number;
  paused_features?: number[];
};

type Asset = {
  symbol: string;
  ticker: string;
  name: string;
  address: `0x${string}`;
  decimals: number;
  multiplier: number;
  /** Ordinal 0 is TRANSFER: only that one stops the token from moving. */
  paused: boolean;
  /** As the issuer last counted it, for when the chain does not answer. */
  listedSupply: number | null;
};

/** TSLAc is TSLA, BRK.Bc is BRK.B: Coinbase adds a lowercase c to the share's ticker. */
export const tickerOf = (symbol: string) => symbol.replace(/c$/, "");

/** An address asks for NVDAc, nvdac, NVDAC or NVDA alike. */
const sameToken = (token: { symbol: string; ticker: string }, asked: string) =>
  token.symbol.toUpperCase() === asked.toUpperCase() || token.ticker === asked.toUpperCase();

const getAssets = cached(5 * 60_000, 60 * 60_000, () => shared("assets", 5 * 60_000, 60 * 60_000, async () => {
  const listed: Listed[] = [];
  let page = "";
  for (let i = 0; i < 5; i++) {
    const answer = await getJson<{ tokens: Listed[]; next_page_token?: string }>(
      `${ISSUER}?page_size=500&include_zero_supply=false${page ? `&page_token=${encodeURIComponent(page)}` : ""}`,
    );
    listed.push(...answer.tokens);
    if (!answer.next_page_token) break;
    page = answer.next_page_token;
  }
  return listed.map(
    (token): Asset => ({
      symbol: token.symbol,
      ticker: tickerOf(token.symbol),
      name: token.name.replace(/\s*\(Coinbase Tokenized Stock\)$/, ""),
      address: getAddress(token.contract_address),
      decimals: token.decimals || 8,
      multiplier: price(token.multiplier) ?? 1,
      paused: (token.paused_features ?? []).includes(0),
      listedSupply: Number.isFinite(token.total_supply) ? token.total_supply! : null,
    }),
  );
}));

type Priced = { price: number; at: string; change24h: number | null };

/** One price for every token. Fails as a whole, so a gap is never shown as a token without a price. */
const getPrices = cached(30_000, 10 * 60_000, () => shared("prices", 60_000, 30 * 60_000, async () => {
  const keys = (await getAssets()).map((asset) => `base:${asset.address.toLowerCase()}`);
  const groups = Array.from({ length: Math.ceil(keys.length / PRICE_BATCH) }, (_, i) =>
    keys.slice(i * PRICE_BATCH, (i + 1) * PRICE_BATCH).join(","),
  );
  const [now, moves] = await Promise.all([
    Promise.all(groups.map((group) => getJson<{ coins: Record<string, { price: number; timestamp: number }> }>(`${PRICES}/prices/current/${group}`))),
    Promise.all(groups.map((group) => getJson<{ coins: Record<string, number> }>(`${PRICES}/percentage/${group}?period=24h`))).catch(() => []),
  ]);
  const change = Object.assign({}, ...moves.map((answer) => answer.coins)) as Record<string, number>;
  const priced: [string, Priced][] = [];
  for (const answer of now) {
    for (const [key, coin] of Object.entries(answer.coins)) {
      const last = price(coin.price);
      if (!last) continue;
      const moved = Number(change[key]);
      priced.push([key.slice(5).toLowerCase(), { price: last, at: new Date(coin.timestamp * 1000).toISOString(), change24h: Number.isFinite(moved) ? moved : null }]);
    }
  }
  if (!priced.length) throw new Error("No token prices came back");
  return priced;
}));

const getSupplies = cached(2 * 60_000, 60 * 60_000, () => shared("supplies", 2 * 60_000, 60 * 60_000, async () => {
  const assets = await getAssets();
  const results = answered(await rpc.multicall({
    batchSize: 0,
    contracts: assets.map(
      (asset) => ({ address: asset.address, abi: erc20Abi, functionName: "totalSupply" }) as const,
    ),
  }));
  return assets.flatMap((asset, i) => {
    const result = results[i];
    return result.status === "success"
      ? [[asset.symbol, Number(formatUnits(result.result, asset.decimals))] as const]
      : [];
  });
}));

/** The onchain feed of each token that has one, by symbol. The issuer lists them; the docs say not to hardcode them. */
const getFeeds = cached(60 * 60_000, 24 * 60 * 60_000, () => shared("feeds", 60 * 60_000, 24 * 60 * 60_000, async () => {
  const [{ nav_feeds }, assets] = await Promise.all([
    getJson<{ nav_feeds: { contract_address: string; nav_feed_address: string }[] }>(`${ISSUER}/nav-feeds`),
    getAssets(),
  ]);
  const byAddress = new Map(assets.map((asset) => [asset.address.toLowerCase(), asset.symbol]));
  return nav_feeds.flatMap((entry) => {
    const symbol = byAddress.get(entry.contract_address.toLowerCase());
    return symbol ? [[symbol, { address: getAddress(entry.nav_feed_address), decimals: FEED_DECIMALS }] as const] : [];
  });
}).then((entries) => new Map(entries)));

type RawPool = {
  baseToken: { address: string };
  priceUsd?: string;
  liquidity?: { usd?: number };
  volume?: { h24?: number };
};

type Pools = { largest: Map<string, PoolReading>; traded: Map<string, number> };

const getPools = cached(60_000, 30 * 60_000, async (): Promise<Pools> => {
  const { largest, traded } = await shared("pools", 5 * 60_000, 6 * 60 * 60_000, readPools);
  return { largest: new Map(largest), traded: new Map(traded) };
});

/** Fails as a whole, so a gap is never read as "no pool". */
async function readPools() {
  const addresses = (await getAssets()).map((asset) => asset.address);
  const groups = Array.from({ length: Math.ceil(addresses.length / 30) }, (_, i) =>
    addresses.slice(i * 30, (i + 1) * 30),
  );
  const answers = await Promise.all(
    groups.map(async (group) => {
      const url = `${POOLS}/${group.join(",")}`;
      return getJson<RawPool[]>(url).catch(async () => {
        await new Promise((resolve) => setTimeout(resolve, 300 + Math.random() * 700));
        return getJson<RawPool[]>(url);
      });
    }),
  );
  const largest = new Map<string, PoolReading>();
  const traded = new Map<string, number>();
  const readAt = new Date().toISOString();
  for (const raw of answers.flat()) {
    const token = raw.baseToken.address.toLowerCase();
    traded.set(token, (traded.get(token) ?? 0) + (raw.volume?.h24 ?? 0));
    const last = price(raw.priceUsd);
    const sizeUsd = raw.liquidity?.usd ?? 0;
    if (!last || sizeUsd < SMALLEST_POOL_USD || sizeUsd <= (largest.get(token)?.sizeUsd ?? 0)) continue;
    largest.set(token, { price: last, sizeUsd, volume24hUsd: raw.volume?.h24 ?? 0, readAt });
  }
  return { largest: [...largest], traded: [...traded] };
}

export const getStockTokens = cached(15_000, 5 * 60_000, async (): Promise<StockToken[]> => {
  const [assets, prices, supplies, feeds, pools] = await Promise.all([
    getAssets(),
    getPrices().then((list) => new Map(list)),
    getSupplies().then((list) => new Map(list)).catch(() => new Map<string, number>()),
    getFeeds().catch(() => new Map<string, never>()),
    getPools().catch((error: Error) => {
      console.error("pools not read", error.message);
      return null;
    }),
  ]);
  return assets
    .map((asset): StockToken => {
      const key = asset.address.toLowerCase();
      const priced = prices.get(key);
      const tokenPrice = priced?.price ?? null;
      const supply = supplies.get(asset.symbol) ?? asset.listedSupply;
      const largest = pools?.largest.get(key);
      // Under half or over twice the price, the pool is abandoned or rigged, and its price is no price.
      const sound = largest && (!tokenPrice || (largest.price > tokenPrice / 2 && largest.price < tokenPrice * 2));
      const pool = sound ? largest : null;
      return {
        symbol: asset.symbol,
        ticker: asset.ticker,
        name: asset.name,
        exchange: exchangeOf(asset.ticker),
        address: asset.address,
        decimals: asset.decimals,
        tokenPrice,
        sharePrice: tokenPrice && tokenPrice / asset.multiplier,
        change24h: priced?.change24h ?? null,
        priceAt: priced?.at ?? null,
        multiplier: asset.multiplier,
        paused: asset.paused,
        hasFeed: feeds.has(asset.symbol),
        hasPool: pools && pool !== null,
        pool,
        tradedUsd: pools ? (pools.traded.get(key) ?? 0) : null,
        supply,
        supplyValueUsd: supply !== null && tokenPrice ? supply * tokenPrice : null,
      };
    })
    .sort((a, b) => (b.tradedUsd ?? 0) - (a.tradedUsd ?? 0) || (b.supplyValueUsd ?? 0) - (a.supplyValueUsd ?? 0));
});

type ListedAction = {
  id: string;
  uri: string;
  symbol: string;
  description: string;
  status: string;
  announced_at?: string;
  applied_at?: string;
};
type Terms = {
  type?: string;
  ex_date?: string;
  payment_date?: string;
  dividend_rate_per_share?: string;
};
/** Details read per action, a few each time, since the list leaves out the dates. */
const DETAILS_PER_READ = 6;

/** Soonest upcoming first, then the most recent past ones. */
export const getCorporateActions = cached(
  60 * 60_000,
  24 * 60 * 60_000,
  async (): Promise<CorporateAction[]> => {
    const read = await shared<{ actions: CorporateAction[]; terms: [string, Terms][] }>(
      "corporate actions",
      60 * 60_000,
      24 * 60 * 60_000,
      async (last) => {
        const { corporate_actions } = await getJson<{ corporate_actions: ListedAction[] }>(
          `${ISSUER}/corporate-actions?page_size=500`,
        );
        const terms = new Map(last?.terms ?? []);
        const wanted = corporate_actions.filter((action) => !terms.has(action.id) && action.status.endsWith("ANNOUNCED"));
        const details = await Promise.allSettled(
          wanted.slice(0, DETAILS_PER_READ).map((action) => getJson<{ terms?: Terms }>(action.uri)),
        );
        details.forEach((detail, i) => {
          if (detail.status === "fulfilled") terms.set(wanted[i].id, detail.value.terms ?? {});
        });
        const actions = corporate_actions.map((action): CorporateAction => {
          const known = terms.get(action.id);
          const applied = action.status.endsWith("APPLIED");
          const rate = Number(known?.dividend_rate_per_share);
          return {
            symbol: action.symbol,
            kind: action.description.charAt(0) + action.description.slice(1).toLowerCase(),
            status: applied ? "completed" : "in progress",
            processDate: applied ? (action.applied_at?.slice(0, 10) ?? null) : (known?.payment_date ?? null),
            detail: [Number.isFinite(rate) && rate > 0 ? `${usd(rate)} per share` : "", known?.ex_date ? `ex-dividend ${known.ex_date}` : ""]
              .filter(Boolean)
              .join(", "),
          };
        });
        // Only details of actions still listed are kept.
        const listed = new Set(corporate_actions.map((action) => action.id));
        return { actions, terms: [...terms].filter(([id]) => listed.has(id)) };
      },
    );
    return read.actions;
  },
);

export async function getUpcomingActions(limit: number): Promise<CorporateAction[]> {
  // Dates carry no time zone; the market's own date decides what is still ahead.
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
  // Coinbase also lists actions for tokens with nothing in existence, which the site does not show.
  const [actions, assets] = await Promise.all([getCorporateActions(), getAssets().catch(() => null)]);
  const listed = assets && new Set(assets.map((asset) => asset.symbol));
  return actions
    .filter((action) => !listed || listed.has(action.symbol))
    .filter((action) => action.status === "in progress" && (action.processDate ?? "") >= today)
    .sort((a, b) => a.processDate!.localeCompare(b.processDate!))
    .slice(0, limit);
}

export const getChainSnapshot = cached(10_000, 60_000, async (): Promise<ChainSnapshot> => {
  const [block, gas, activity] = await Promise.allSettled([
    rpc.getBlock(),
    rpc.getGasPrice(),
    getActivity(),
  ]);
  if (block.status === "rejected" && activity.status === "rejected") throw block.reason;
  return {
    block: block.status === "fulfilled" ? Number(block.value.number) : null,
    blockAt:
      block.status === "fulfilled"
        ? new Date(Number(block.value.timestamp) * 1000).toISOString()
        : null,
    gasGwei: gas.status === "fulfilled" ? Number(formatGwei(gas.value)) : null,
    tvlUsd: activity.status === "fulfilled" ? activity.value.tvlUsd : null,
    dexVolume24hUsd: activity.status === "fulfilled" ? activity.value.dexVolume24hUsd : null,
    readAt: new Date().toISOString(),
  };
});

const getActivity = cached(5 * 60_000, 60 * 60_000, async () => {
  const [chains, dexs] = await Promise.allSettled([
    shared("tvl", 5 * 60_000, 60 * 60_000, async () => {
      const list = await getJson<{ chainId: number | null; tvl: number }[]>("https://api.llama.fi/v2/chains");
      return price(list.find((chain) => Number(chain.chainId) === baseChain.id)?.tvl);
    }),
    shared("dex volume", 5 * 60_000, 60 * 60_000, async () => {
      const day = await getJson<{ total24h: number | null }>(
        "https://api.llama.fi/overview/dexs/base?excludeTotalDataChart=true&excludeTotalDataChartBreakdown=true",
      );
      return price(day.total24h);
    }),
  ]);
  if (chains.status === "rejected" && dexs.status === "rejected") throw chains.reason;
  return {
    tvlUsd: chains.status === "fulfilled" ? chains.value : null,
    dexVolume24hUsd: dexs.status === "fulfilled" ? dexs.value : null,
  };
});
const toReading = (
  address: `0x${string}`,
  decimals: number,
  answer: bigint,
  updatedAt: bigint,
): FeedReading | null =>
  answer > BigInt(0) && updatedAt > BigInt(0)
    ? {
        address,
        price: Number(formatUnits(answer, decimals)),
        updatedAt: new Date(Number(updatedAt) * 1000).toISOString(),
        ageMinutes: Math.max(0, Math.round((Date.now() / 1000 - Number(updatedAt)) / 60)),
      }
    : null;

/** Latest onchain price for each symbol that has a feed, in one call. */
export async function getFeedReadings(symbols: string[]): Promise<Map<string, FeedReading>> {
  const feeds = await getFeeds();
  const wanted = symbols.flatMap((symbol) => {
    const feed = feeds.get(symbol);
    return feed ? [{ symbol, ...feed }] : [];
  });
  if (!wanted.length) return new Map();
  const results = answered(await rpc.multicall({
    batchSize: 0,
    contracts: wanted.map(
      (feed) =>
        ({ address: feed.address, abi: feedAbi, functionName: "latestRoundData" }) as const,
    ),
  }));
  return new Map(
    wanted.flatMap((feed, i) => {
      const result = results[i];
      if (result.status !== "success") return [];
      const reading = toReading(feed.address, feed.decimals, result.result[1], result.result[3]);
      return reading ? [[feed.symbol, reading] as const] : [];
    }),
  );
}

/** Walks back through the feed's own rounds, so the chart is what the chain recorded. */
async function getFeedHistory(symbol: string): Promise<{ feed: FeedReading; history: FeedPoint[] } | null> {
  const entry = (await getFeeds()).get(symbol);
  if (!entry) return null;
  const { address, decimals } = entry;
  const [roundId, answer, , updatedAt] = await rpc.readContract({
    address,
    abi: feedAbi,
    functionName: "latestRoundData",
  });
  const feed = toReading(address, decimals, answer, updatedAt);
  if (!feed) return null;

  // A round id is (phase << 64) | round, and rounds restart at 1 in each phase.
  const round = Number(roundId & BigInt("0xffffffffffffffff"));
  const ids = Array.from({ length: Math.min(HISTORY_ROUNDS, round) }, (_, i) => roundId - BigInt(i));
  const rounds = await rpc.multicall({
    batchSize: 0,
    contracts: ids.map(
      (id) => ({ address, abi: feedAbi, functionName: "getRoundData", args: [id] }) as const,
    ),
  }).then(answered).catch(() => null);
  const history = (rounds ?? [])
    .flatMap((result): FeedPoint[] =>
      result.status === "success" && result.result[1] > BigInt(0) && result.result[3] > BigInt(0)
        ? [
            {
              t: Number(result.result[3]) * 1000,
              price: Number(formatUnits(result.result[1], decimals)),
            },
          ]
        : [],
    )
    .sort((a, b) => a.t - b.t);
  return { feed, history };
}

export async function getTokenDetail(symbol: string): Promise<TokenDetail | null> {
  const token = (await getStockTokens()).find((t) => sameToken(t, symbol));
  if (!token) return null;
  symbol = token.symbol;
  const [feed, actions] = await Promise.allSettled([getFeedHistory(symbol), getCorporateActions()]);
  return {
    token,
    feed: feed.status === "fulfilled" ? (feed.value?.feed ?? null) : null,
    history: feed.status === "fulfilled" ? (feed.value?.history ?? []) : [],
    actions:
      actions.status === "fulfilled" ? actions.value.filter((a) => a.symbol === symbol) : [],
  };
}

const histories = new Map<string, { at: number; points: FeedPoint[] }>();

/** The share's price about every hour for up to three days, for tokens with no onchain feed to chart. */
export async function getShareHistory(symbol: string): Promise<FeedPoint[] | null> {
  const asset = (await getAssets()).find((a) => sameToken(a, symbol));
  const address = asset?.address;
  symbol = asset?.symbol ?? symbol;
  if (!address) return null;
  const kept = histories.get(symbol);
  if (kept && Date.now() - kept.at < 10 * 60_000) return kept.points;
  const { coins } = await getJson<{ coins: Record<string, { prices: { timestamp: number; price: number }[] }> }>(
    `${PRICES}/chart/base:${address.toLowerCase()}?span=72&period=1h&searchWidth=1800`,
  );
  const points = (Object.values(coins)[0]?.prices ?? []).flatMap((p, i, all): FeedPoint[] =>
    price(p.price) && p.timestamp !== all[i - 1]?.timestamp ? [{ t: p.timestamp * 1000, price: p.price }] : [],
  );
  histories.set(symbol, { at: Date.now(), points });
  return points;
}

export async function getHoldings(owner: `0x${string}`): Promise<Holding[]> {
  const tokens = await getStockTokens();
  const balances = answered(await walletRpc.multicall({
    batchSize: 0,
    contracts: tokens.map(
      (token) =>
        ({
          address: token.address,
          abi: erc20Abi,
          functionName: "balanceOf",
          args: [owner],
        }) as const,
    ),
  }));
  return tokens
    .flatMap((token, i): Holding[] => {
      const result = balances[i];
      if (result.status !== "success" || result.result === BigInt(0)) return [];
      const balance = Number(formatUnits(result.result, token.decimals));
      return [
        {
          symbol: token.symbol,
          name: token.name,
          address: token.address,
          balance,
          valueUsd: token.tokenPrice ? balance * token.tokenPrice : null,
        },
      ];
    })
    .sort((a, b) => (b.valueUsd ?? 0) - (a.valueUsd ?? 0));
}
