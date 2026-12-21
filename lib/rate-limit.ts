import { host } from "./host";

const WINDOW_MS = 10 * 60_000;

const asked = new Map<string, number[]>();

/**
 * So many questions every ten minutes per visitor. On Cloudflare a Durable Object
 * (worker.mjs) counts, so the limit holds across all the copies of the site
 * that run at once. Elsewhere this process counts in its own memory.
 */
export async function takeQuestion(
  /** An IP address, or the wallet of a holder. */
  who: string,
  limit: number,
): Promise<{ ok: true } | { ok: false; retryInMinutes: number }> {
  // One IPv6 connection owns a whole /64, so the rest of the address says nothing.
  const visitor = who.includes(":") ? who.split("::")[0].split(":").slice(0, 4).join(":") : who;
  const counter = host()?.env.ASK_COUNTER;
  const wait = counter
    ? await counter.get(counter.idFromName(visitor)).take(limit, WINDOW_MS)
    : takeHere(visitor, limit);
  return wait ? { ok: false, retryInMinutes: Math.ceil(wait / 60_000) } : { ok: true };
}

/** Returns 0, or the milliseconds until the next question is free. */
function takeHere(visitor: string, limit: number): number {
  const now = Date.now();
  if (asked.size > 10_000) {
    for (const [k, times] of asked) if (now - times[times.length - 1] > WINDOW_MS) asked.delete(k);
  }
  const recent = (asked.get(visitor) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= limit) return WINDOW_MS - (now - recent[0]);
  asked.set(visitor, [...recent, now]);
  return 0;
}
