import { connection } from "next/server";

import { getChainSnapshot, getStockTokens, getUpcomingActions } from "@/lib/data";
import type { Live } from "@/lib/live";

/** What the pages show, in one reply. A source that fails leaves a gap, never an error page. */
export async function GET() {
  await connection();
  const or = <T>(reading: Promise<T>) =>
    reading.catch((error) => {
      console.error("not read", error);
      return null;
    });
  const [tokens, chain, actions] = await Promise.all([
    or(getStockTokens()),
    or(getChainSnapshot()),
    or(getUpcomingActions(60)),
  ]);
  if (!tokens && !chain) return Response.json({ message: "The figures did not arrive." }, { status: 502 });
  return Response.json({ tokens, chain, actions } satisfies Live);
}
