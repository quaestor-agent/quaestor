/** Rename the project here. Every page, title and prompt reads from this file. */
export const site = {
  name: "Quaestor",
  url: "https://quaestor.live",
  tagline: "Ask about Stock Tokens on Robinhood Chain",
  description:
    "Quaestor reads live Stock Token prices, onchain feeds and chain activity on Robinhood Chain, then answers your question using only those figures.",
  /** The project's own token. Its address is in lib/qua.ts, and the $QUA page says where it stands. */
  ticker: "$QUA",
  /** Linked from the footer and the menu. */
  xUrl: "https://x.com/quaestor_agent",
  githubUrl: "https://github.com/quaestor-agent",
} as const;

/** Where the figures come from. Named in the Docs only, on the Data sources page. */
export const sources = {
  quotes: {
    label: "Robinhood Stock Token API",
    url: "https://docs.robinhood.com/chain/stock-token-apis/",
  },
  feeds: {
    label: "Chainlink feeds",
    url: "https://docs.chain.link/data-feeds/price-feeds/addresses?network=robinhood",
  },
  chain: {
    label: "Robinhood Chain RPC",
    url: "https://docs.robinhood.com/chain/connecting/",
  },
  activity: {
    label: "DefiLlama",
    url: "https://defillama.com/chain/robinhood-chain",
  },
  pools: {
    label: "DEX Screener",
    url: "https://dexscreener.com/robinhood",
  },
  explorer: {
    label: "Blockscout",
    url: "https://robinhoodchain.blockscout.com",
  },
  listings: {
    label: "Nasdaq Trader symbol directory",
    url: "https://www.nasdaqtrader.com/trader.aspx?id=symboldirdefs",
  },
} as const;

/** Mirrors the cache times in lib/data.ts. Change both together. */
export const freshness = [
  { figure: "Bid, ask, day range, shares traded", source: "quotes", again: "15 seconds", reused: "a few minutes" },
  { figure: "Token list and multiplier", source: "quotes", again: "5 minutes", reused: "an hour" },
  { figure: "Dividends and splits", source: "quotes", again: "1 hour", reused: "a day" },
  { figure: "Onchain feed price", source: "feeds", again: "every question", reused: "not reused" },
  { figure: "DEX pool price, size and trading", source: "pools", again: "5 minutes", reused: "6 hours" },
  { figure: "Share price over three days", source: "activity", again: "10 minutes", reused: "not reused" },
  { figure: "Tokens in existence", source: "chain", again: "2 minutes", reused: "an hour" },
  { figure: "Latest block and gas price", source: "chain", again: "10 seconds", reused: "a minute at most" },
  { figure: "DEX volume and value locked", source: "activity", again: "5 minutes", reused: "an hour" },
] as const;
