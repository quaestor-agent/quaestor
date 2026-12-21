import { connection } from "next/server";

import { getTokenDetail } from "@/lib/data";

export async function GET(_: Request, { params }: { params: Promise<{ symbol: string }> }) {
  await connection();
  const symbol = (await params).symbol.toUpperCase();
  try {
    const detail = await getTokenDetail(symbol);
    return detail
      ? Response.json(detail)
      : Response.json({ message: `No Tokenized Stock called ${symbol}.` }, { status: 404 });
  } catch (error) {
    console.error("token detail not read", error);
    return Response.json({ message: "That token could not be read." }, { status: 502 });
  }
}
