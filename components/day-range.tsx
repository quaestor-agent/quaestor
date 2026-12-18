import { usd } from "@/lib/format";
import type { StockToken } from "@/lib/types";

/** Where the price sits between today's low and high, all for one token. */
export function DayRange({ token }: { token: StockToken }) {
  const { dayLow, dayHigh, sharePrice, multiplier } = token;
  if (!dayLow || !dayHigh || !sharePrice || dayHigh <= dayLow) {
    return <span className="text-sm text-muted-foreground">range not read</span>;
  }
  const [low, now, high] = [dayLow, sharePrice, dayHigh].map((price) => usd(price * multiplier));
  const at = Math.min(1, Math.max(0, (sharePrice - dayLow) / (dayHigh - dayLow))) * 100;
  return (
    <span
      role="img"
      aria-label={`At ${now}, today between ${low} and ${high}`}
      className="block min-w-36"
    >
      <span className="relative block h-2">
        <span className="absolute inset-x-0 top-1/2 h-px bg-foreground/25" />
        <span className="absolute top-1/2 left-0 h-px bg-foreground" style={{ width: `${at}%` }} />
        <span
          className="absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 bg-foreground"
          style={{ left: `${at}%` }}
        />
      </span>
      <span className="mt-1.5 flex justify-between font-mono text-xs text-muted-foreground">
        <span>{low}</span>
        <span>{high}</span>
      </span>
    </span>
  );
}
