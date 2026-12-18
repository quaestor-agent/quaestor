const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 });
const whole = new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 });

export const NOT_READ = "not read";

export const usd = (n: number | null) =>
  n === null
    ? NOT_READ
    : n.toLocaleString("en-US", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: n < 1 ? 4 : 2,
      });

export const usdCompact = (n: number | null) => (n === null ? NOT_READ : `$${compact.format(n)}`);
export const numCompact = (n: number | null) => (n === null ? NOT_READ : compact.format(n));
export const num = (n: number | null) => (n === null ? NOT_READ : whole.format(n));
export const bps = (n: number | null) => (n === null ? NOT_READ : `${(n / 100).toFixed(2)}%`);
/** A signed percentage from a fraction: 0.0042 reads "+0.42%". */
export function signedPct(n: number | null) {
  if (n === null) return NOT_READ;
  const v = (n * 100).toFixed(2);
  if (Number(v) === 0) return "0.00%";
  return n > 0 ? `+${v}%` : `−${v.slice(1)}%`;
}
export const shortAddress = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

export function age(minutes: number) {
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 48 * 60) return `${Math.round(minutes / 60)} hr ago`;
  return `${Math.round(minutes / 1440)} days ago`;
}

/** Calendar dates carry no time zone, so they are formatted as UTC. */
export const day = (iso: string) =>
  new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  });

/** New York time, the clock US markets run on. */
export const etTime = (iso: string) =>
  `${new Date(iso).toLocaleTimeString("en-US", { timeZone: "America/New_York" })} ET`;
