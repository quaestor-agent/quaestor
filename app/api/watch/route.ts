import { z } from "zod";

import { passSchema, readHolder, walletOf } from "@/lib/pass";
import { isPushService, push } from "@/lib/push";
import { MOST, qua } from "@/lib/qua";
import { takeQuestion } from "@/lib/rate-limit";
import { num } from "@/lib/format";
import { site } from "@/lib/site";
import { DEFAULTS, KINDS, type WatchReply } from "@/lib/watch";
import { briefFor } from "@/lib/watch-round";
import { book } from "@/lib/watch-store";

const asked = z.object({
  pass: passSchema,
  do: z.enum(["read", "save", "stop"]),
  settings: z
    .object({
      tokens: z.array(z.string().regex(/^[A-Z.]{1,8}$/)).max(MOST.tokens),
      kinds: z.array(z.enum(KINDS.map((kind) => kind.id))).max(KINDS.length),
      brief: z.boolean(),
    })
    .optional(),
  /** A browser that wants messages. */
  browser: z
    .object({
      endpoint: z.string().max(1000).refine(isPushService),
      p256dh: z.string().regex(/^[\w-]{87}$/),
      auth: z.string().regex(/^[\w-]{22}$/),
    })
    .optional(),
  /** The address of one that no longer does. */
  drop: z.string().max(1000).optional(),
});

const say = (status: number, message: string) =>
  Response.json({ message }, { status, headers: { "cache-control": "no-store" } });

/** A holder's alerts and brief. POST, so the pass stays out of URLs and access logs. */
export async function POST(request: Request) {
  if (!process.env.QUA_ON) return say(404, "Not open yet.");
  const parsed = asked.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return say(400, "That could not be saved. Reload the page and try again.");
  const { pass, settings, browser, drop, do: task } = parsed.data;
  const wallet = await walletOf(pass);
  if (!wallet) return say(401, "That sign-in is not valid, or it has ended.");
  const turn = await takeQuestion(`watch ${wallet.toLowerCase()}`, 60);
  if (!turn.ok) return say(429, `That was a lot of changes. Try again in ${turn.retryInMinutes} min.`);

  // Whoever sold everything can still turn it off.
  if (task === "stop") {
    await book("stop", wallet);
    return Response.json({ stopped: true }, { headers: { "cache-control": "no-store" } });
  }
  try {
    const { level } = await readHolder(wallet);
    if (level === null) return say(403, `Alerts and the brief open from ${num(qua.levels[0].hold)} ${site.ticker}.`);
  } catch (error) {
    console.error("$QUA not read", (error as Error).message);
    return say(502, `Your ${site.ticker} could not be read just now. Try again in a moment.`);
  }

  const before = await book("read", wallet);
  const keys = await book("keys");
  // Opening the page counts as coming back.
  const now = task === "save" || before ? await book("save", wallet, settings ?? {}, browser, drop) : null;
  const isNew = browser && !before?.browsers.some((b) => b.endpoint === browser.endpoint);
  const sent = isNew
    ? await push(browser, { title: "Messages are on", body: `This is how ${site.name} tells you about your Tokenized Stocks.`, tag: "first" }, keys)
    : undefined;
  if (sent === "gone") await book("dropBrowser", wallet, browser!.endpoint);

  const picked = now?.tokens ?? DEFAULTS.tokens;
  const changed = task === "read" || picked.join() !== (before?.tokens ?? []).join();
  const brief = changed
    ? await briefFor(wallet, picked).catch((error: Error) => {
        console.error("brief not made", error.message);
        return undefined;
      })
    : undefined;
  const { tokens, kinds, brief: wanted } = now ?? DEFAULTS;
  return Response.json(
    {
      settings: { tokens, kinds, brief: wanted },
      browsers: (now?.browsers ?? []).map((b) => b.endpoint).filter((endpoint) => sent !== "gone" || endpoint !== browser!.endpoint),
      notes: now?.notes ?? [],
      brief,
      key: keys.publicKey,
      sent,
    } satisfies WatchReply,
    { headers: { "cache-control": "no-store" } },
  );
}
