import "server-only";

import {
  getChainSnapshot,
  getCorporateActions,
  getFeedReadings,
  getHoldings,
  getStockTokens,
} from "./data";
import { findSymbols } from "./match";
import { FREE } from "./qua";
import type { Ranked, Reading, StockToken } from "./types";

const OVERVIEW_TOKENS = 15;
/** Asks about what the person holds, without naming it. */
const OWN = /\b(my|mine|portfolio|holdings?|wallet|i (own|hold|have))\b/i;

/**
 * Reads everything one question needs. Symbols the visitor attached come first,
 * then those named in the question, then those named in the question before it,
 * so "and the multiplier?" still knows which token it is about.
 */
export async function takeReading(input: {
  question: string;
  previousQuestion?: string;
  attached: string[];
  wallet?: `0x${string}`;
  /** How many tokens are read in full. With room for a portfolio, a question about one reads all of it. */
  room?: number;
}): Promise<Reading> {
  const [tokens, chain, actions, holdings] = await Promise.allSettled([
    getStockTokens(),
    getChainSnapshot(),
    getCorporateActions(),
    input.wallet ? getHoldings(input.wallet) : Promise.resolve(null),
  ]);
  const room = input.room ?? FREE.tokens;
  const missing: string[] = [];
  const all: StockToken[] = tokens.status === "fulfilled" ? tokens.value : [];
  if (tokens.status === "rejected") missing.push("Tokenized Stock prices");
  if (chain.status === "rejected") missing.push("Base activity");
  if (actions.status === "rejected") missing.push("corporate actions");
  if (holdings.status === "rejected") missing.push("wallet balances");

  let symbols = [...new Set([...input.attached, ...findSymbols(input.question, all)])];
  if (!symbols.length && room > FREE.tokens && holdings.status === "fulfilled" && OWN.test(input.question)) {
    symbols = (holdings.value ?? []).map((holding) => holding.symbol);
  }
  if (!symbols.length && input.previousQuestion) {
    symbols = findSymbols(input.previousQuestion, all);
  }
  const bySymbol = new Map(all.map((token) => [token.symbol, token]));
  const named = symbols.slice(0, room).flatMap((symbol) => bySymbol.get(symbol) ?? []);
  const overview = named.length === 0;
  const chosen = overview ? all.slice(0, OVERVIEW_TOKENS) : named;

  const feeds = await getFeedReadings(chosen.map((token) => token.symbol)).catch(() => {
    missing.push("onchain price feeds");
    return new Map();
  });
  const held = holdings.status === "fulfilled" ? holdings.value : null;
  const corporate = actions.status === "fulfilled" ? actions.value : [];

  return {
    readAt: new Date().toISOString(),
    chain:
      chain.status === "fulfilled"
        ? chain.value
        : {
            block: null,
            blockAt: null,
            gasGwei: null,
            tvlUsd: null,
            dexVolume24hUsd: null,
            readAt: new Date().toISOString(),
          },
    tokens: chosen.map((token) => ({
      ...token,
      feed: feeds.get(token.symbol) ?? null,
      actions: overview ? [] : corporate.filter((action) => action.symbol === token.symbol),
    })),
    overview,
    rankings: overview && all.length ? rank(all) : null,
    holdings: held,
    holdingsValueUsd: held && Math.round(held.reduce((sum, holding) => sum + (holding.valueUsd ?? 0), 0) * 100) / 100,
    missing,
  };
}

function rank(tokens: StockToken[]): Reading["rankings"] {
  const top = (value: (token: StockToken) => number | null): Ranked[] =>
    tokens
      .flatMap((token) => {
        const v = value(token);
        return v === null ? [] : [{ symbol: token.symbol, value: v }];
      })
      .sort((a, b) => b.value - a.value)
      .slice(0, 8);
  return {
    of: tokens.length,
    biggestMoves: tokens
      .flatMap((token) => (token.change24h === null ? [] : [{ symbol: token.symbol, value: token.change24h }]))
      .sort((a, b) => Math.abs(b.value) - Math.abs(a.value))
      .slice(0, 8),
    highestMultiplier: top((token) => token.multiplier),
    largestOnChain: top((token) => token.supplyValueUsd),
    mostTradedOnChain: top((token) => token.tradedUsd),
  };
}
