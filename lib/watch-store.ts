import "server-only";

import { host } from "./host";
import { type Storage, WatchBook } from "./watch-book";

/** Without Cloudflare, what was saved lasts as long as this process. Kept on globalThis, or each route has its own. */
function here(): WatchBook {
  const own = globalThis as { watchBook?: WatchBook };
  if (!own.watchBook) {
    const kept = new Map<string, unknown>();
    const storage: Storage = {
      get: async (key) => structuredClone(kept.get(key)),
      put: async (key, value) => void kept.set(key, structuredClone(value)),
      delete: async (key) => kept.delete(key),
      list: async ({ prefix }) => new Map([...kept].filter(([key]) => key.startsWith(prefix)).sort()),
    };
    own.watchBook = new WatchBook(storage);
  }
  return own.watchBook;
}

type Does = {
  [M in keyof WatchBook]: WatchBook[M] extends (...args: infer A) => Promise<infer R> ? { takes: A; gives: R } : never;
};

/** Asks the one book that all copies of the site share: a Durable Object on Cloudflare (worker.mjs). */
export async function book<M extends keyof WatchBook>(method: M, ...args: Does[M]["takes"]): Promise<Does[M]["gives"]> {
  const shared = host()?.env.WATCH;
  if (shared) return (await shared.get(shared.idFromName("watch")).call(method, args)) as Does[M]["gives"];
  const own = here();
  return (own[method] as unknown as (...args: Does[M]["takes"]) => Promise<Does[M]["gives"]>).apply(own, args);
}
