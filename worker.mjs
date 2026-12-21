// What Cloudflare runs: the API built by OpenNext, and what keeps it answering. The pages never come
// here: they are plain files, which Cloudflare hands out by itself, also when this Worker is over its limit.
import { DurableObject, WorkerEntrypoint } from "cloudflare:workers";

import site from "./.open-next/worker.js";
import { WatchBook } from "./lib/watch-book";

export * from "./.open-next/worker.js";

/*
 * Making a reply can take more CPU time than Cloudflare's Free plan allows a request (10 ms), so replies
 * are made in a Durable Object (Maker), which may take 30 seconds, and callers share copies. A copy older
 * than FRESH seconds is still handed out while a new one is made. After KEPT seconds it is gone.
 */
const FRESH = 30;
const KEPT = 60;
/** These are also kept for all cities, renewed every five minutes and good for ten. */
const KEPT_STOCK = 600;
const MAIN = ["/api/live", "/api/tokens", "/api/pulse"];
/** How often a reply is tried before the caller is asked to come back. */
const TRIES = 4;

const shared = (request, url) => request.method === "GET" && !/^\/api\/(ask|holdings)/.test(url.pathname);

/** The same request without anything that belongs to one visitor. */
const plain = (url) => new Request(`https://quaestor.live${url.pathname}`, { redirect: "manual" });

const versionOf = (env) => env.VERSION?.id ?? "local";
/** A reply belongs to the version that made it: the next one may have other fields. */
const nameOf = (url, env) => `https://quaestor.live${url.pathname}?version=${versionOf(env)}`;

const stock = (env, name) => env.STOCK.get(env.STOCK.idFromName(name));

/** A kept copy as an answer to a visitor. */
function answer(body, kept, made) {
  const headers = new Headers(kept);
  headers.set("cache-control", "no-cache");
  headers.set("x-copy-age", String(Math.max(0, Math.round((Date.now() - made) / 1000))));
  for (const own of ["age", "x-made"]) headers.delete(own);
  return new Response(body, { headers });
}

/** Where replies are made. Two of them, so that one slow reply does not hold up all others. */
const maker = (env, path) => {
  const sum = [...path].reduce((total, letter) => total + letter.charCodeAt(0), 0);
  return env.MAKER.get(env.MAKER.idFromName(`maker ${sum % 2}`));
};

/** A reply that is certainly there is never "not found", and 405 is what a half-loaded server answers. */
const broken = (status, path) => status >= 500 || status === 405 || (status === 404 && MAIN.includes(path));

/** Makes a reply and keeps a copy of it in this city. Null when it could not be made. */
async function make(url, env, ctx) {
  for (let tries = 0; tries < TRIES; tries++) {
    if (tries) await new Promise((resolve) => setTimeout(resolve, 200 * tries));
    try {
      // The last tries do without the Durable Object, in case its allowance for the day is used up.
      const place = tries < TRIES - 2 ? maker(env, url.pathname) : ctx.exports.Renewal;
      const made = await place.fetch(plain(url));
      const body = made.body && (await made.arrayBuffer());
      if (broken(made.status, url.pathname)) throw new Error(`answered ${made.status}`);
      // Right after an update the other side may still run the version before.
      if (made.headers.get("x-version") !== versionOf(env)) throw new Error("made by another version");
      const headers = new Headers(made.headers);
      headers.delete("x-version");
      if (made.status === 200 && body) {
        const kept = new Headers(headers);
        kept.set("x-made", String(Date.now()));
        kept.set("cache-control", `public, max-age=${KEPT}`);
        kept.delete("vary");
        ctx.waitUntil(
          caches.default
            .put(nameOf(url, env), new Response(body, { headers: kept }))
            .catch((error) => console.error("copy not kept:", error.message)),
        );
      }
      return new Response(body, { status: made.status, statusText: made.statusText, headers });
    } catch (error) {
      console.error("not made:", error.message, url.pathname);
    }
  }
  return null;
}

async function reply(url, env, ctx) {
  const copy = await caches.default.match(nameOf(url, env));
  if (copy) {
    const made = Number(copy.headers.get("x-made"));
    if (Date.now() - made > FRESH * 1000) ctx.waitUntil(make(url, env, ctx));
    return answer(copy.body, copy.headers, made);
  }
  // Nobody in this city asked for it lately.
  if (MAIN.includes(url.pathname)) {
    const kept = await stock(env, "replies").read(nameOf(url, env)).catch(() => null);
    if (kept && Date.now() - kept.made < KEPT_STOCK * 1000) {
      ctx.waitUntil(make(url, env, ctx));
      return answer(kept.body, kept.headers, kept.made);
    }
  }
  return (
    (await make(url, env, ctx)) ??
    Response.json(
      { message: "That could not be read just now. Try again in a moment." },
      { status: 503, headers: { "retry-after": "3", "cache-control": "no-store" } },
    )
  );
}

/** Questions and balances belong to one visitor: never kept, but answered where there is time enough. */
async function personal(request, url, env, ctx) {
  const again = request.clone();
  try {
    const answered = await maker(env, url.pathname).fetch(request);
    if (answered.status !== 405) return answered;
  } catch (error) {
    console.error("not answered:", error.message, url.pathname);
  }
  return site.fetch(again, env, ctx);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    // Only addresses without a file get here: the "not found" page.
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(request);
    if (!shared(request, url)) return personal(request, url, env, ctx);
    // Should the copies ever fail, the reply is made the usual way.
    return reply(url, env, ctx).catch((error) => {
      console.error("no copy:", error.message);
      return site.fetch(request, env, ctx);
    });
  },

  /** Every five minutes: makes the main replies anew, and with them the readings behind them. Then the alerts. */
  async scheduled(_event, env) {
    for (const path of MAIN) {
      try {
        const made = await maker(env, path).fetch(`https://quaestor.live${path}`);
        await made.body?.cancel();
      } catch (error) {
        console.error("not warmed:", error.message, path);
      }
    }
    try {
      const key = await env.WATCH.get(env.WATCH.idFromName("watch")).call("roundKey", []);
      const round = new Request("https://quaestor.live/api/watch/round", { method: "POST", headers: { "x-round-key": key } });
      const done = await maker(env, "/api/watch/round").fetch(round);
      console.log("round", done.status, await done.text());
    } catch (error) {
      console.error("no round:", error.message);
    }
  },
};

async function whole(request, env, ctx) {
  const response = await site.fetch(request, env, ctx);
  // Read to the end first: a reply that was cut off halfway must not reach a visitor.
  const body = response.body && (await response.arrayBuffer());
  const headers = new Headers(response.headers);
  headers.set("x-version", versionOf(env));
  return new Response(body, { status: response.status, statusText: response.statusText, headers });
}

/** Makes replies with time enough, and stocks the main ones for every city. */
export class Maker extends DurableObject {
  making = new Map();

  async fetch(request) {
    const url = new URL(request.url);
    if (!shared(request, url)) return site.fetch(request, this.env, this.ctx);
    // Visitors who ask for the same thing at the same moment wait for one and the same.
    const name = nameOf(url, this.env);
    let making = this.making.get(name);
    if (!making) {
      making = this.produce(request, url, name).finally(() => this.making.delete(name));
      this.making.set(name, making);
    }
    return (await making).clone();
  }

  async produce(request, url, name) {
    const made = await whole(request, this.env, this.ctx);
    if (made.status === 200 && MAIN.includes(url.pathname)) {
      const headers = new Headers(made.headers);
      for (const own of ["x-version", "vary"]) headers.delete(own);
      const body = await made.clone().arrayBuffer();
      this.ctx.waitUntil(
        stock(this.env, "replies")
          .write(name, { body, headers: [...headers], made: Date.now() }, versionOf(this.env))
          .catch((error) => console.error("not stocked:", error.message)),
      );
    }
    return made;
  }
}

/** Makes a reply within a request's allowance, for when the Maker cannot. Only this Worker can call it. */
export class Renewal extends WorkerEntrypoint {
  fetch(request) {
    return whole(request, this.env, this.ctx);
  }
}

/** Holds the main replies and the readings for every city, so one that failed there can be served from here. */
export class Stock extends DurableObject {
  async read(name) {
    return (await this.ctx.storage.get(name)) ?? null;
  }

  /** With a version, whatever an earlier version left is thrown away first. */
  async write(name, value, version) {
    if (version && (await this.ctx.storage.get("version")) !== version) {
      await this.ctx.storage.deleteAll();
      await this.ctx.storage.put("version", version);
    }
    const kept = await this.ctx.storage.get(name);
    if (!kept || kept.made < value.made) await this.ctx.storage.put(name, value);
  }
}

/** What holders want to be told, and what they were told (lib/watch-book.ts). There is one. */
export class Watch extends DurableObject {
  book = new WatchBook(this.ctx.storage);

  call(method, args) {
    return this.book[method](...args);
  }
}

/** One per visitor. Holds only the times of the last questions and forgets them once the window is over. */
export class AskCounter extends DurableObject {
  /** Takes one question out of the allowance. Returns 0, or the milliseconds until the next one is free. */
  async take(limit, windowMs) {
    const now = Date.now();
    const asked = ((await this.ctx.storage.get("asked")) ?? []).filter((time) => now - time < windowMs);
    if (asked.length >= limit) return windowMs - (now - asked[0]);
    await this.ctx.storage.put("asked", [...asked, now]);
    await this.ctx.storage.setAlarm(now + windowMs);
    return 0;
  }

  async alarm() {
    await this.ctx.storage.deleteAll();
  }
}
