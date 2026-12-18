import "server-only";

import { createPublicClient, erc20Abi, fallback, formatGwei, formatUnits, http, parseAbi } from "viem";

import { robinhoodChain } from "./chain";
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

const API = "https://api.robinhood.com/rhj";
/** Chainlink's own directory of feed addresses; the docs say not to hardcode them. */
const FEED_DIRECTORY = "https://reference-data-directory.vercel.app/feeds-robinhood-mainnet.json";
const HISTORY_ROUNDS = 72;
/** Trading pools on the chain's DEXs, at most 30 tokens a request. */
const POOLS = "https://api.dexscreener.com/tokens/v1/robinhood";
/** Below this a pool's price says nothing: one small trade moves it by percents. */
const SMALLEST_POOL_USD = 1_000;

const OWN_RPC = process.env.ROBINHOOD_RPC_URL || undefined;
/**
 * For public figures. Robinhood's own node turns most requests from Cloudflare
 * away (429), so a second node of the same chain answers when the first does not.
 */
export const rpc = createPublicClient({
  chain: robinhoodChain,
  transport: fallback([
    http(OWN_RPC, { timeout: 10_000, retryCount: 0 }),
    http("https://robinhood-rpc.publicnode.com", { timeout: 10_000 }),
  ]),
});
/** For wallet balances. One node only: the Privacy page names everyone who receives an address. */
const walletRpc = createPublicClient({
  chain: robinhoodChain,
  transport: http(OWN_RPC, { timeout: 10_000, retryCount: 5, retryDelay: 300 }),
});

const feedAbi = parseAbi([
  "function latestRoundData() view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)",
  "function getRoundData(uint80 roundId) view returns (uint80 roundId, int256 answer, uint256 startedAt, uint256 updatedAt, uint80 answeredInRound)",
]);
const stockTokenAbi = parseAbi(["function oraclePaused() view returns (bool)"]);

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
async function shared<T>(name: string, fresh: number, kept: number, load: () => Promise<T>): Promise<T> {
  const cloud = host();
  const id = cloud?.env.STOCK?.idFromName("readings");
  if (!cloud || !id) return load();
  const stock = cloud.env.STOCK!.get(id);
  const last = (await stock.read(name).catch(() => null)) as { value: T; made: number } | null;
  if (last && Date.now() - last.made < fresh) return last.value;
  try {
    const value = await load();
    cloud.ctx.waitUntil(stock.write(name, { value, made: Date.now() }).catch(() => {}));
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

type Deployment = { contractAddress: `0x${string}`; chainId: number };
type Asset = {
  tokenSymbol: string;
  tokenName: string;
  deployments: Deployment[];
  currentMultiplier: string;
  status: string;
};
type Quote = {
  tokenSymbol: string;
  bid: string;
  ask: string;
  dailyTradingVolume: string;
  isTradingHalt: boolean;
  generatedAt: string;
  dailyHigh?: string;
  dailyLow?: string;
};

const getAssets = cached(5 * 60_000, 60 * 60_000, () => shared("assets", 5 * 60_000, 60 * 60_000, async () => {
  const { assets } = await getJson<{ assets: Asset[] }>(`${API}/assets`);
  return assets.flatMap((asset) => {
    const address = asset.deployments.find((d) => d.chainId === robinhoodChain.id)?.contractAddress;
    return address && asset.status === "ASSET_STATUS_ACTIVE" ? [{ ...asset, address }] : [];
  });
}));

const getQuotes = cached(15_000, 5 * 60_000, async () => {
  const { quotes } = await getJson<{ quotes: Quote[] }>(`${API}/prices`);
  return new Map(quotes.map((quote) => [quote.tokenSymbol, quote]));
});

const getSupplies = cached(2 * 60_000, 60 * 60_000, () => shared("supplies", 2 * 60_000, 60 * 60_000, async () => {
  const assets = await getAssets();
  const results = answered(await rpc.multicall({
    batchSize: 0,
    contracts: assets.map(
      (asset) => ({ address: asset.address, abi: erc20Abi, functionName: "totalSupply" }) as const,
    ),
  }));
  return new Map(
    assets.flatMap((asset, i) => {
      const result = results[i];
      return result.status === "success"
        ? [[asset.tokenSymbol, Number(formatUnits(result.result, 18))] as const]
        : [];
    }),
  );
}));

type FeedEntry = { name: string; proxyAddress: `0x${string}` | null; decimals: number };

const getFeeds = cached(60 * 60_000, 24 * 60 * 60_000, () => shared("feeds", 60 * 60_000, 24 * 60 * 60_000, async () => {
  const entries = await getJson<FeedEntry[]>(FEED_DIRECTORY);
  return new Map(
    entries.flatMap((entry) => {
      // "Robinhood NVDA / USD" and "Robinhood DELL-USD" price one Stock Token.
      const symbol = /^Robinhood ([A-Z.]+)\s*[/-]\s*USD$/.exec(entry.name)?.[1];
      return symbol && entry.proxyAddress
        ? [[symbol, { address: entry.proxyAddress, decimals: entry.decimals }] as const]
        : [];
    }),
  );
}));

type RawPool = {
  baseToken: { address: string };
  priceUsd?: string;
  liquidity?: { usd?: number };
  volume?: { h24?: number };
};

/** The largest pool of each token, by lowercase address. */
const getPools = cached(60_000, 30 * 60_000, async () => new Map(await shared("pools", 5 * 60_000, 6 * 60 * 60_000, readPools)));

/** Fails as a whole, so a gap is never read as "no pool". */
async function readPools(): Promise<[string, PoolReading][]> {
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
  const pools = new Map<string, PoolReading>();
  const readAt = new Date().toISOString();
  for (const raw of answers.flat()) {
    const token = raw.baseToken.address.toLowerCase();
    const last = price(raw.priceUsd);
    const sizeUsd = raw.liquidity?.usd ?? 0;
    if (!last || sizeUsd < SMALLEST_POOL_USD || sizeUsd <= (pools.get(token)?.sizeUsd ?? 0)) continue;
    pools.set(token, { price: last, sizeUsd, volume24hUsd: raw.volume?.h24 ?? 0, readAt });
  }
  return [...pools];
}

export const getStockTokens = cached(15_000, 5 * 60_000, async (): Promise<StockToken[]> => {
  const [assets, quotes, supplies, feeds, pools] = await Promise.all([
    getAssets(),
    getQuotes(),
    getSupplies().catch(() => new Map<string, number>()),
    getFeeds().catch(() => new Map<string, never>()),
    getPools().catch((error: Error) => {
      console.error("pools not read", error.message);
      return null;
    }),
  ]);
  return assets
    .flatMap((asset): StockToken[] => {
      const quote = quotes.get(asset.tokenSymbol);
      if (!quote) return [];
      const bid = price(quote.bid);
      const ask = price(quote.ask);
      const sharePrice = bid && ask ? (bid + ask) / 2 : null;
      const multiplier = price(asset.currentMultiplier) ?? 1;
      const tokenPrice = sharePrice && sharePrice * multiplier;
      const supply = supplies.get(asset.tokenSymbol) ?? null;
      const largest = pools?.get(asset.address.toLowerCase());
      // Under half or over twice the quote, the pool is abandoned or rigged, and its price is no price.
      const sound = largest && (!tokenPrice || (largest.price > tokenPrice / 2 && largest.price < tokenPrice * 2));
      const pool = sound ? largest : null;
      return [
        {
          symbol: asset.tokenSymbol,
          name: asset.tokenName
            .replace(/\s*•\s*Robinhood Token$/, "")
            .replace(/,?(\s+Class [A-C])?\s+Common Stock$/i, ""),
          exchange: exchangeOf(asset.tokenSymbol),
          address: asset.address,
          tokenPrice,
          sharePrice,
          bid,
          ask,
          spreadBps: bid && ask && sharePrice ? ((ask - bid) / sharePrice) * 10_000 : null,
          dayLow: price(quote.dailyLow),
          dayHigh: price(quote.dailyHigh),
          multiplier,
          shareVolume: Number(quote.dailyTradingVolume) || 0,
          halted: quote.isTradingHalt,
          quotedAt: quote.generatedAt,
          hasFeed: feeds.has(asset.tokenSymbol),
          hasPool: pools && pool !== null,
          pool,
          supply,
          supplyValueUsd: supply !== null && tokenPrice ? supply * tokenPrice : null,
        },
      ];
    })
    .sort((a, b) => b.shareVolume - a.shareVolume);
});

type RawAction = {
  type: string;
  status: string;
  processDate?: { year: number; month: number; day: number } | null;
  tokenSymbol: string;
  details: Record<string, Record<string, string>>;
};

function describeAction(details: RawAction["details"]): string {
  const [key, d] = Object.entries(details ?? {})[0] ?? [];
  switch (key) {
    case "cashDividend":
      return `${usd(Number(d.rate))} per share`;
    case "stockDividend":
      return `${Number(d.rate)} shares per share`;
    case "forwardSplit":
    case "reverseSplit":
      return `${Number(d.newRate)} new for ${Number(d.oldRate)} old`;
    default:
      return "";
  }
}

/** Soonest upcoming first, then the most recent past ones. */
export const getCorporateActions = cached(
  60 * 60_000,
  24 * 60 * 60_000,
  async (): Promise<CorporateAction[]> => {
    const { corpActions } = await getJson<{ corpActions: RawAction[] }>(`${API}/corporate-actions`);
    return corpActions.map((action) => {
      const date = action.processDate;
      const words = action.type.replace("CORPORATE_ACTION_TYPE_", "").replaceAll("_", " ");
      return {
        symbol: action.tokenSymbol,
        kind: words.charAt(0) + words.slice(1).toLowerCase(),
        status: action.status.endsWith("COMPLETED") ? "completed" : "in progress",
        processDate: date
          ? `${date.year}-${String(date.month).padStart(2, "0")}-${String(date.day).padStart(2, "0")}`
          : null,
        detail: describeAction(action.details),
      };
    });
  },
);

export async function getUpcomingActions(limit: number): Promise<CorporateAction[]> {
  // Dates carry no time zone; the market's own date decides what is still ahead.
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "America/New_York" }).format(new Date());
  return (await getCorporateActions())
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
      return price(list.find((chain) => Number(chain.chainId) === robinhoodChain.id)?.tvl);
    }),
    shared("dex volume", 5 * 60_000, 60 * 60_000, async () => {
      const day = await getJson<{ total24h: number | null }>(
        "https://api.llama.fi/overview/dexs/robinhood-chain?excludeTotalDataChart=true&excludeTotalDataChartBreakdown=true",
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
  const token = (await getStockTokens()).find((t) => t.symbol === symbol);
  if (!token) return null;
  const [feed, actions, paused] = await Promise.allSettled([
    getFeedHistory(symbol),
    getCorporateActions(),
    rpc.readContract({ address: token.address, abi: stockTokenAbi, functionName: "oraclePaused" }),
  ]);
  return {
    token,
    feed: feed.status === "fulfilled" ? (feed.value?.feed ?? null) : null,
    history: feed.status === "fulfilled" ? (feed.value?.history ?? []) : [],
    actions:
      actions.status === "fulfilled" ? actions.value.filter((a) => a.symbol === symbol) : [],
    oraclePaused: paused.status === "fulfilled" ? paused.value : null,
  };
}

const histories = new Map<string, { at: number; points: FeedPoint[] }>();

/** The share's price about every hour for up to three days, for tokens with no onchain feed to chart. */
export async function getShareHistory(symbol: string): Promise<FeedPoint[] | null> {
  const address = (await getAssets()).find((asset) => asset.tokenSymbol === symbol)?.address;
  if (!address) return null;
  const kept = histories.get(symbol);
  if (kept && Date.now() - kept.at < 10 * 60_000) return kept.points;
  const { coins } = await getJson<{ coins: Record<string, { prices: { timestamp: number; price: number }[] }> }>(
    `https://coins.llama.fi/chart/robinhood:${address}?span=72&period=1h&searchWidth=1800`,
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
      const balance = Number(formatUnits(result.result, 18));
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
