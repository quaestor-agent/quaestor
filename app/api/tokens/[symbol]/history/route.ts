import { connection } from "next/server";

import { getShareHistory } from "@/lib/data";

export async function GET(_: Request, { params }: { params: Promise<{ symbol: string }> }) {
  await connection();
  const symbol = (await params).symbol.toUpperCase();
  try {
    const points = await getShareHistory(symbol);
    return points
      ? Response.json({ points })
      : Response.json({ message: `No Tokenized Stock called ${symbol}.` }, { status: 404 });
  } catch (error) {
    console.error("share history not read", error);
    return Response.json({ message: "The price history could not be read." }, { status: 502 });
  }
}
