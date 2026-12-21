"use client";

import { useEffect, useState } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { get } from "@/lib/get";
import type { ChainSnapshot, StockToken, TokenDetail } from "@/lib/types";

const short = ({ symbol, name, exchange, tokenPrice, sharePrice, multiplier, change24h, supply }: StockToken) => ({
  symbol,
  name,
  exchange,
  tokenPrice,
  sharePrice,
  multiplier,
  change24h,
  supply,
});

const samples = {
  "/api/tokens": async () => (await get<StockToken[]>("/api/tokens")).slice(0, 1).map(short),
  "/api/tokens/NVDAc": async () => {
    const detail = await get<TokenDetail>("/api/tokens/NVDAc");
    return { token: short(detail.token), feed: detail.feed, history: detail.history.slice(-2) };
  },
  "/api/pulse": () => get<ChainSnapshot>("/api/pulse"),
};

/** What the address answers right now, shortened. */
export function ApiSample({ path }: { path: keyof typeof samples }) {
  const [value, setValue] = useState<unknown>(undefined);
  useEffect(() => {
    let shown = true;
    samples[path]()
      .catch(() => null)
      .then((next) => {
        if (shown) setValue(next);
      });
    return () => {
      shown = false;
    };
  }, [path]);
  if (value === undefined) return <Skeleton className="h-60 w-full" />;
  return (
    <pre className="overflow-x-auto p-5 font-mono text-[0.8125rem] leading-relaxed text-muted-foreground">
      {value ? JSON.stringify(value, null, 2) : "The source did not answer just now."}
    </pre>
  );
}
