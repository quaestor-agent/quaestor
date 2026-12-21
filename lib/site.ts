/** Rename the project here. Every page, title and prompt reads from this file. */
export const site = {
  name: "Quaestor",
  url: "https://quaestor.live",
  tagline: "Ask about tokenized stocks on Base",
  description:
    "Quaestor reads live prices of Coinbase’s Tokenized Stocks, onchain feeds and chain activity on Base, then answers your question using only those figures.",
  /** The project's own token. Its address is in lib/qua.ts, and the $QUA page says where it stands. */
  ticker: "$QUA",
  /** Linked from the footer and the menu. */
  xUrl: "https://x.com/quaestor_agent",
  githubUrl: "https://github.com/quaestor-agent",
} as const;

/** Where the figures come from. Named in the Docs only, on the Data sources page. */
export const sources = {
  issuer: {
    label: "Coinbase Tokenized Stocks API",
    url: "https://docs.base.org/build-on-base/integrate-defi/list-tokenized-stocks",
  },
  prices: {
    label: "DefiLlama prices",
    url: "https://defillama.com/docs/api",
  },
  feeds: {
    label: "Chainlink feeds",
    url: "https://docs.chain.link/data-feeds/tokenized-equity-feeds/coinbase",
  },
  chain: {
    label: "Base RPC",
    url: "https://docs.base.org/base-chain/quickstart/connecting-to-base",
  },
  activity: {
    label: "DefiLlama",
    url: "https://defillama.com/chain/base",
  },
  pools: {
    label: "DEX Screener",
    url: "https://dexscreener.com/base",
  },
  explorer: {
    label: "Basescan",
    url: "https://basescan.org",
  },
  listings: {
    label: "Nasdaq Trader symbol directory",
    url: "https://www.nasdaqtrader.com/trader.aspx?id=symboldirdefs",
  },
} as const;

/** Mirrors the cache times in lib/data.ts. Change both together. */
export const freshness = [
  { figure: "Token price and 24-hour move", source: "prices", again: "1 minute", reused: "half an hour" },
  { figure: "Token list, multiplier and paused transfers", source: "issuer", again: "5 minutes", reused: "an hour" },
  { figure: "Dividends and splits", source: "issuer", again: "1 hour", reused: "a day" },
  { figure: "Onchain feed price", source: "feeds", again: "every question", reused: "not reused" },
  { figure: "DEX pool price, size and trading", source: "pools", again: "5 minutes", reused: "6 hours" },
  { figure: "Token price over three days", source: "prices", again: "10 minutes", reused: "not reused" },
  { figure: "Tokens in existence", source: "chain", again: "2 minutes", reused: "an hour" },
  { figure: "Latest block and gas price", source: "chain", again: "10 seconds", reused: "a minute at most" },
  { figure: "DEX volume and value locked", source: "activity", again: "5 minutes", reused: "an hour" },
] as const;
