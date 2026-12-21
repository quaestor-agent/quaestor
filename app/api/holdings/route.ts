import { isAddress } from "viem";

import { getHoldings } from "@/lib/data";

/** POST, so the wallet address stays out of URLs and access logs. */
export async function POST(request: Request) {
  const address = (await request.json().catch(() => null))?.address;
  if (typeof address !== "string" || !isAddress(address)) {
    return Response.json({ message: "That is not a wallet address." }, { status: 400 });
  }
  try {
    return Response.json(await getHoldings(address));
  } catch (error) {
    console.error("holdings not read", error);
    return Response.json({ message: "The balances did not arrive." }, { status: 502 });
  }
}
