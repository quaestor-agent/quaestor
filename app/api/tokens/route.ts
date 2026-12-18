import { connection } from "next/server";

import { getStockTokens } from "@/lib/data";

export async function GET() {
  await connection();
  try {
    return Response.json(await getStockTokens());
  } catch (error) {
    console.error("stock tokens not read", error);
    return Response.json({ message: "Stock Token prices did not arrive." }, { status: 502 });
  }
}
