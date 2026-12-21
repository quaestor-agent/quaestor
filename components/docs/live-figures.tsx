"use client";

import { useEffect, useState } from "react";

import { num, signedPct, usd, usdCompact } from "@/lib/format";
import { get } from "@/lib/get";
import { useLive } from "@/lib/live";
import type { TokenDetail } from "@/lib/types";

const meanings = [
  ["Token price", "The price of one token. It follows the share price times the multiplier."],
  ["Onchain price", "The same token’s price on Base. For tokens with a Chainlink feed it is the price the feed last wrote. For the others it is the last trade in the token’s largest DEX pool."],
  ["DEX pool", "How much money is in that pool. In a pool under $10,000 the price can be several percent off, and a modest trade moves it."],
  ["DEX premium", "How far the last trade in that pool sits above (+) or below (−) the token price. A few percent is ordinary in a small pool or while the market is closed."],
  ["24h move", "How far the token price moved over the last 24 hours."],
  ["Shares per token", "The multiplier. At 1.0000 a token stands for exactly one share."],
  ["Traded onchain", "Dollars traded in all of the token’s DEX pools on Base over the last day."],
  ["Value onchain", "All the tokens in existence, times the token price. It is not the company’s market value."],
  ["Listed on", "The exchange where the share trades. The token itself is not traded there."],
  ["Latest block", "The newest block on Base when the figures were read."],
  ["DEX volume, 24h", "Trading on the chain’s decentralized exchanges over the last day, counted by DefiLlama."],
] as const;

/** The list with the figures of this moment. */
export function LiveFigures() {
  const live = useLive();
  const [feed, setFeed] = useState<number | null>(null);
  useEffect(() => {
    const controller = new AbortController();
    get<TokenDetail>("/api/tokens/NVDAc", controller.signal)
      .then((detail) => setFeed(detail.feed?.price ?? null))
      .catch(() => {});
    return () => controller.abort();
  }, []);
  if (!live) return <Figures now={null} />;
  const { chain } = live;
  const nvda = live.tokens?.find((token) => token.symbol === "NVDAc");
  return (
    <Figures
      now={[
        usd(nvda?.tokenPrice ?? null),
        usd(feed),
        usdCompact(nvda?.pool?.sizeUsd ?? null),
        signedPct(nvda?.pool && nvda.tokenPrice ? nvda.pool.price / nvda.tokenPrice - 1 : null),
        signedPct(nvda?.change24h == null ? null : nvda.change24h / 100),
        nvda ? nvda.multiplier.toFixed(4) : "not read",
        usdCompact(nvda?.tradedUsd ?? null),
        usdCompact(nvda?.supplyValueUsd ?? null),
        nvda?.exchange ?? "not read",
        num(chain?.block ?? null),
        usdCompact(chain?.dexVolume24hUsd ?? null),
      ]}
    />
  );
}

/** `now` is null while the figures are still being read. */
function Figures({ now }: { now: string[] | null }) {
  return (
    <table className="ledger">
      <thead>
        <tr>
          <th className="max-md:hidden">Figure</th>
          <th className="max-md:hidden">What it means</th>
          <th className="md:hidden">Figure and meaning</th>
          <th className="num hl">Right now</th>
        </tr>
      </thead>
      <tbody>
        {meanings.map(([name, meaning], i) => (
          <tr key={name} className="align-top">
            <th scope="row" className="text-foreground md:w-40">
              {name}
              <span className="mt-1 block font-normal text-muted-foreground md:hidden">{meaning}</span>
            </th>
            <td className="max-md:hidden">{meaning}</td>
            <td className="num hl leading-6">{now ? now[i] : "…"}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
