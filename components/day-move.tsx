import { signedPct } from "@/lib/format";
import type { StockToken } from "@/lib/types";

/** How far the token price moved over the last day, as a bar from the middle. */
export function DayMove({ token }: { token: StockToken }) {
  const { change24h } = token;
  if (change24h === null) return <span className="text-sm text-muted-foreground">24h move not read</span>;
  // A move of 10% or more fills its half of the bar.
  const reach = Math.min(1, Math.abs(change24h) / 10) * 50;
  return (
    <span role="img" aria-label={`${signedPct(change24h / 100)} over the last 24 hours`} className="block min-w-36">
      <span className="relative block h-2">
        <span className="absolute inset-x-0 top-1/2 h-px bg-foreground/25" />
        <span className="absolute top-0 left-1/2 h-2 w-px bg-foreground/40" />
        <span
          className="absolute top-1/2 h-0.5 -translate-y-1/2 bg-foreground"
          style={change24h >= 0 ? { left: "50%", width: `${reach}%` } : { right: "50%", width: `${reach}%` }}
        />
      </span>
      <span className="mt-1.5 flex justify-between font-mono text-xs text-muted-foreground">
        <span>24h</span>
        <span className="text-foreground">{signedPct(change24h / 100)}</span>
      </span>
    </span>
  );
}
