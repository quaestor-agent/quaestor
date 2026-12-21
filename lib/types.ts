export type StockToken = {
  /** Coinbase's ticker for the token: the share's own ticker with a lowercase c, like TSLAc. */
  symbol: string;
  /** The underlying share's ticker, like TSLA. Logos, sectors and listings go by it. */
  ticker: string;
  name: string;
  /** Where the underlying share is listed. The token itself is not traded there. */
  exchange: string | null;
  address: `0x${string}`;
  decimals: number;
  /** Price of one token in USD. */
  tokenPrice: number | null;
  /** What one underlying share comes to at that price: tokenPrice divided by the multiplier. */
  sharePrice: number | null;
  /** How far tokenPrice moved over the last 24 hours, in percent. */
  change24h: number | null;
  /** When tokenPrice was last recorded. */
  priceAt: string | null;
  /** Shares of the underlying each token stands for. */
  multiplier: number;
  /** The issuer has paused transfers of the token. */
  paused: boolean;
  hasFeed: boolean;
  /** False when no DEX pool is big enough to price the token, null when the pools were not read. */
  hasPool: boolean | null;
  pool: PoolReading | null;
  /** USD traded in all of the token's DEX pools on Base over the last day. Null when the pools were not read. */
  tradedUsd: number | null;
  /** Tokens in existence on Base. */
  supply: number | null;
  supplyValueUsd: number | null;
};

/** The token's largest trading pool on Base. */
export type PoolReading = {
  /** Price of one token in USD, as the pool last traded it. */
  price: number;
  /** Everything in the pool, in USD. The smaller it is, the less the price says. */
  sizeUsd: number;
  volume24hUsd: number;
  readAt: string;
};

export type FeedPoint = { t: number; price: number };

export type FeedReading = {
  address: `0x${string}`;
  price: number;
  updatedAt: string;
  ageMinutes: number;
};

export type CorporateAction = {
  symbol: string;
  kind: string;
  status: "in progress" | "completed";
  processDate: string | null;
  detail: string;
};

export type ChainSnapshot = {
  block: number | null;
  blockAt: string | null;
  gasGwei: number | null;
  tvlUsd: number | null;
  dexVolume24hUsd: number | null;
  readAt: string;
};

export type TokenDetail = {
  token: StockToken;
  feed: FeedReading | null;
  history: FeedPoint[];
  actions: CorporateAction[];
};

export type Holding = {
  symbol: string;
  name: string;
  address: string;
  balance: number;
  valueUsd: number | null;
};

export type Ranked = { symbol: string; value: number };

/** What the agent was handed for one question. Shown beside the answer. */
export type Reading = {
  readAt: string;
  chain: ChainSnapshot;
  tokens: (StockToken & {
    feed: FeedReading | null;
    actions: CorporateAction[];
  })[];
  /** True when no token was named and the most traded ones were read instead. */
  overview: boolean;
  /** Extremes across every Tokenized Stock, so "which has the most…" is never answered from a sample. */
  rankings: { of: number; biggestMoves: Ranked[]; highestMultiplier: Ranked[]; largestOnChain: Ranked[]; mostTradedOnChain: Ranked[] } | null;
  holdings: Holding[] | null;
  /** Added up here: a model that adds up a long list itself gets it wrong. */
  holdingsValueUsd: number | null;
  /** Sources that did not answer. */
  missing: string[];
};

export type AskEvent =
  | { type: "reading"; reading: Reading }
  | { type: "text"; text: string }
  | { type: "done" }
  | { type: "error"; code: AskErrorCode; message: string };

export type AskErrorCode =
  | "not_connected"
  | "rate_limited"
  | "busy"
  | "declined"
  | "cut_off"
  | "bad_request"
  | "failed";
