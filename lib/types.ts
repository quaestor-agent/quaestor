export type StockToken = {
  symbol: string;
  name: string;
  /** Where the underlying share is listed. The token itself is not traded there. */
  exchange: string | null;
  address: `0x${string}`;
  /** Price of one token in USD: share mid-price times the multiplier. */
  tokenPrice: number | null;
  /** Mid-price of one underlying share in USD. */
  sharePrice: number | null;
  bid: number | null;
  ask: number | null;
  spreadBps: number | null;
  dayLow: number | null;
  dayHigh: number | null;
  /** Shares of the underlying each token stands for. */
  multiplier: number;
  /** Shares traded today in the underlying, not on Robinhood Chain. */
  shareVolume: number;
  halted: boolean;
  quotedAt: string;
  hasFeed: boolean;
  /** False when no DEX pool is big enough to price the token, null when the pools were not read. */
  hasPool: boolean | null;
  pool: PoolReading | null;
  /** Tokens in existence on Robinhood Chain. */
  supply: number | null;
  supplyValueUsd: number | null;
};

/** The token's largest trading pool on Robinhood Chain. */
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
  oraclePaused: boolean | null;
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
  /** Extremes across every Stock Token, so "which has the most…" is never answered from a sample. */
  rankings: { of: number; widestSpread: Ranked[]; highestMultiplier: Ranked[]; largestOnChain: Ranked[]; mostTradedOnChain: Ranked[] } | null;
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
