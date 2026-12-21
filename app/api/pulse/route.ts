import { connection } from "next/server";

import { getChainSnapshot } from "@/lib/data";

export async function GET() {
  await connection();
  try {
    return Response.json(await getChainSnapshot());
  } catch (error) {
    console.error("chain not read", error);
    return Response.json({ message: "Base did not answer." }, { status: 502 });
  }
}
