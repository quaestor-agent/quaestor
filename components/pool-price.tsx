import { usd, usdCompact } from "@/lib/format";
import type { StockToken } from "@/lib/types";

/** What the token last traded at in its DEX pool, with the pool's size: a small pool prices it loosely. */
export function PoolPrice({ token }: { token: StockToken }) {
  if (!token.pool) return token.hasPool === false && !token.hasFeed ? "no active pool" : "not read";
  return (
    <>
      {usd(token.pool.price)}
      <span className="block text-xs text-muted-foreground">
        in a {usdCompact(token.pool.sizeUsd)} pool
      </span>
    </>
  );
}
