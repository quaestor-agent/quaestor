"use client";

import { AskDemo } from "@/components/ask-demo";
import { Skeleton } from "@/components/ui/skeleton";
import { NOT_READ, num, signedPct, usd, usdCompact } from "@/lib/format";
import { useLive } from "@/lib/live";

/** Plays with a token that stands for more than one share, so the question makes sense. */
export function LiveDemo() {
  const live = useLive();
  if (!live) return <Skeleton className="mt-12 h-[23rem] w-full" />;
  const token = live.tokens?.find((t) => t.sharePrice && t.tokenPrice && t.multiplier > 1.0005);
  if (!token) {
    return (
      <AskDemo
        question="Why is one token worth more than one share?"
        rows={[["One share", NOT_READ], ["Shares per token", NOT_READ], ["One token", NOT_READ]]}
        answer="The figures did not arrive this time, so it would say that instead of guessing."
      />
    );
  }
  const shares = token.multiplier.toFixed(4);
  return (
    <AskDemo
      question={`Why is one ${token.symbol} token worth more than one share?`}
      rows={[
        ["One share", usd(token.sharePrice)],
        ["Shares per token", shares],
        ["One token", usd(token.tokenPrice)],
        ["Last 24 hours", signedPct(token.change24h === null ? null : token.change24h / 100)],
      ]}
      answer={`One ${token.symbol} token stands for ${shares} shares. At ${usd(token.sharePrice)} a share, that makes about ${usd(token.tokenPrice)}.`}
    />
  );
}

/** The chain in one line, under the buttons. */
export function Pulse() {
  const live = useLive();
  if (!live) return <Skeleton className="mx-auto h-5 w-80 max-w-full" />;
  const { chain, tokens } = live;
  return (
    <dl className="flex justify-between gap-4 text-left font-mono text-xs sm:text-[0.8125rem] max-sm:[&>div]:flex-col max-sm:[&>div]:gap-1">
      <div className="flex gap-2.5">
        <dt className="flex items-center gap-2.5 text-muted-foreground">
          <span aria-hidden className={chain?.block ? "size-2 animate-live bg-foreground" : "size-2 border"} />
          block
        </dt>
        <dd>{num(chain?.block ?? null)}</dd>
      </div>
      <div className="flex gap-2.5">
        <dt className="text-muted-foreground">tokens</dt>
        <dd>{tokens?.length ?? NOT_READ}</dd>
      </div>
      <div className="flex gap-2.5">
        <dt className="text-muted-foreground">DEX 24h</dt>
        <dd>{usdCompact(chain?.dexVolume24hUsd ?? null)}</dd>
      </div>
    </dl>
  );
}
