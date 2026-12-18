"use client";

import { Skeleton } from "@/components/ui/skeleton";
import { usd } from "@/lib/format";
import { useLive } from "@/lib/live";

/** The sum with live figures, for the token whose multiplier makes it clearest. */
export function LiveSum() {
  const live = useLive();
  if (!live) return <Skeleton className="mt-10 h-36 w-full" />;
  const token = live.tokens
    ?.filter((t) => t.sharePrice && t.tokenPrice)
    .sort((a, b) => b.multiplier - a.multiplier)[0];
  const shares = token?.multiplier.toLocaleString("en-US", { maximumFractionDigits: 4 });
  return (
    <>
      <dl className="mt-10 grid grid-cols-1 border md:grid-cols-3">
        <Part label={token ? `One ${token.name} share` : "One share"} value={token ? usd(token.sharePrice) : "Price"} />
        <Part sign="×" label="Shares per token" value={shares ?? "Multiplier"} />
        <Part sign="=" label={token ? `One ${token.symbol} token` : "One token"} value={token ? usd(token.tokenPrice) : "Price"} />
      </dl>
      <p className="mt-4 text-sm text-muted-foreground">
        {token
          ? "Live figures."
          : "Live figures did not arrive just now, so this shows the sum in words."}
      </p>
    </>
  );
}

function Part({ sign, label, value }: { sign?: string; label: string; value: string }) {
  return (
    <div className="relative border-b p-6 last:border-b-0 last:bg-secondary md:border-r md:border-b-0 md:p-8 md:last:border-r-0">
      {sign && (
        <span
          aria-hidden
          className="absolute -top-4 left-6 grid size-8 place-items-center border bg-background font-mono text-sm md:top-1/2 md:-left-4 md:-translate-y-1/2"
        >
          {sign}
        </span>
      )}
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd className="mt-3 font-heading text-[clamp(1.5rem,2.6vw,2.25rem)] leading-none whitespace-nowrap">
        {value}
      </dd>
    </div>
  );
}
