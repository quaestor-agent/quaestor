import { round } from "@/lib/watch-round";
import { book } from "@/lib/watch-store";

export const maxDuration = 120;

/** Started every five minutes by the Worker's own clock (worker.mjs), which is the only one to know the key. */
export async function POST(request: Request) {
  const own = process.env.NODE_ENV === "development" || request.headers.get("x-round-key") === (await book("roundKey"));
  if (!process.env.QUA_ON || !own) return Response.json({ message: "Not found." }, { status: 404 });
  try {
    return Response.json(await round());
  } catch (error) {
    console.error("round not finished", error);
    return Response.json({ message: "The round did not finish." }, { status: 502 });
  }
}
