import { passSchema, readHolder, walletOf } from "@/lib/pass";

/** Says what a signed-in wallet holds. POST, so the pass stays out of URLs and access logs. */
export async function POST(request: Request) {
  if (!process.env.QUA_ON) return Response.json({ message: "Not open yet." }, { status: 404 });
  const pass = passSchema.safeParse(await request.json().catch(() => null));
  const wallet = pass.success && (await walletOf(pass.data));
  if (!wallet) return Response.json({ message: "That sign-in is not valid, or it has ended." }, { status: 401 });
  try {
    return Response.json(await readHolder(wallet), { headers: { "cache-control": "no-store" } });
  } catch (error) {
    console.error("$QUA not read", (error as Error).message);
    return Response.json({ message: "The balance did not arrive." }, { status: 502 });
  }
}
