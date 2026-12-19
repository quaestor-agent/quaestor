import { DEFAULTS, MOST_BROWSERS, type Note, type Settings, type Subscription } from "./watch";

/** The part of a Durable Object's storage this needs. On plain Node.js a Map stands in for it. */
export type Storage = {
  get(key: string): Promise<unknown>;
  put(key: string, value: unknown): Promise<void>;
  delete(key: string): Promise<unknown>;
  list(options: { prefix: string }): Promise<Map<string, unknown>>;
};

export type Watcher = Settings & {
  wallet: string;
  browsers: Subscription[];
  /** Newest first. */
  notes: Note[];
  /** What was already said, with the day, so nothing is said twice. */
  said: Record<string, string>;
  /** Whether it still held enough $QUA, and the day that was checked. */
  holds: boolean;
  checkedOn: string;
  seenAt: number;
};

export type PushKeys = { publicKey: string; privateKey: JsonWebKey };

const at = (wallet: string) => `watcher ${wallet.toLowerCase()}`;
const LISTED = 20;
const REMEMBERED_DAYS = 14;

const base64url = (bytes: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(bytes as ArrayBuffer)))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");

/** Everything that is kept for alerts and the brief. Nothing in here leaves the server but what its owner asks for. */
export class WatchBook {
  constructor(private storage: Storage) {}

  async read(wallet: string): Promise<Watcher | null> {
    return ((await this.storage.get(at(wallet))) as Watcher | undefined) ?? null;
  }

  async all(): Promise<Watcher[]> {
    return [...(await this.storage.list({ prefix: "watcher " })).values()] as Watcher[];
  }

  async save(wallet: string, change: Partial<Settings>, browser?: Subscription, drop?: string): Promise<Watcher> {
    const kept = (await this.read(wallet)) ?? {
      ...DEFAULTS,
      wallet: wallet.toLowerCase(),
      browsers: [],
      notes: [],
      said: {},
      holds: true,
      checkedOn: "",
      seenAt: 0,
    };
    const others = kept.browsers.filter((b) => b.endpoint !== drop && b.endpoint !== browser?.endpoint);
    const next: Watcher = {
      ...kept,
      ...change,
      browsers: browser ? [...others, browser].slice(-MOST_BROWSERS) : others,
      // Only its owner can save, after the balance was read.
      holds: true,
      seenAt: Date.now(),
    };
    await this.storage.put(at(wallet), next);
    return next;
  }

  async stop(wallet: string) {
    await this.storage.delete(at(wallet));
  }

  /** The browser no longer takes messages. */
  async dropBrowser(wallet: string, endpoint: string) {
    const kept = await this.read(wallet);
    if (kept) await this.storage.put(at(wallet), { ...kept, browsers: kept.browsers.filter((b) => b.endpoint !== endpoint) });
  }

  async checked(wallet: string, day: string, holds: boolean) {
    const kept = await this.read(wallet);
    if (kept) await this.storage.put(at(wallet), { ...kept, holds, checkedOn: day });
  }

  /** Writes a message down under its keys, unless all of them were said before. */
  async say(wallet: string, keys: string[], day: string, note: Note): Promise<boolean> {
    const kept = await this.read(wallet);
    if (!kept || keys.every((key) => key in kept.said)) return false;
    const old = new Date(Date.parse(day) - REMEMBERED_DAYS * 864e5).toISOString().slice(0, 10);
    const said = Object.fromEntries(Object.entries(kept.said).filter(([, on]) => on >= old));
    for (const key of keys) said[key] = day;
    await this.storage.put(at(wallet), { ...kept, said, notes: [note, ...kept.notes].slice(0, LISTED) });
    return true;
  }

  /** Readings that the next round compares with. */
  async recall(name: string): Promise<unknown> {
    return (await this.storage.get(`state ${name}`)) ?? null;
  }

  async remember(name: string, value: unknown) {
    await this.storage.put(`state ${name}`, value);
  }

  /** Made here the first time, so the private half never was anywhere else. */
  async keys(): Promise<PushKeys> {
    const kept = (await this.storage.get("push keys")) as PushKeys | undefined;
    if (kept) return kept;
    const pair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    const made = {
      publicKey: base64url(await crypto.subtle.exportKey("raw", pair.publicKey)),
      privateKey: await crypto.subtle.exportKey("jwk", pair.privateKey),
    };
    // Another visitor may have been first.
    const first = (await this.storage.get("push keys")) as PushKeys | undefined;
    if (first) return first;
    await this.storage.put("push keys", made);
    return made;
  }

  /** Only the Worker's own clock knows this, so nobody else can start a round. */
  async roundKey(): Promise<string> {
    const kept = (await this.storage.get("round key")) as string | undefined;
    if (kept) return kept;
    const made = base64url(crypto.getRandomValues(new Uint8Array(32)));
    await this.storage.put("round key", made);
    return made;
  }
}
