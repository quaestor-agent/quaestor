import "server-only";

import { getCorporateActions, getFeedReadings, getHoldings, getStockTokens } from "./data";
import { age, bps, day, signedPct, usd } from "./format";
import { readHolder } from "./pass";
import { push } from "./push";
import type { CorporateAction, FeedReading, Holding, StockToken } from "./types";
import { type Brief, type BriefRow, KEPT_DAYS, type Kind, type Note } from "./watch";
import type { Watcher } from "./watch-book";
import { book } from "./watch-store";

const OPEN = 9 * 60 + 30;
const CLOSE = 16 * 60;
/** When the brief goes out, and the note about what is due tomorrow. */
const MORNING = 9 * 60;
const MINUTE = 60_000;

/** A price older than this means that prices are not being recorded at all. */
const QUOTE_MINUTES = 15;
/** A gap between a DEX pool and the token price this small is noise, however much larger than usual. */
const WIDE_BPS = 100;
const TIMES_USUAL = 3;
/** One hour of rounds before "usual" means anything, and one trading day to change it. */
const ROUNDS_FIRST = 12;
const ROUNDS_DAY = 78;
const QUIET_MINUTES = 120;
const QUIET_GAP = 0.01;
/** The Free plan allows a run 50 requests to the outside. Whoever is left is next, five minutes later. */
const MOST_REQUESTS = 30;

/** The clock and the date US markets run on. */
export function newYork(now: Date) {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: "America/New_York",
      weekday: "short",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    })
      .formatToParts(now)
      .map(({ type, value }) => [type, value]),
  );
  return {
    date: `${parts.year}-${parts.month}-${parts.day}`,
    minutes: Number(parts.hour) * 60 + Number(parts.minute),
    weekday: parts.weekday !== "Sat" && parts.weekday !== "Sun",
  };
}

const later = (date: string, days: number) => new Date(Date.parse(date) + days * 864e5).toISOString().slice(0, 10);

/** The last day whose regular hours are over. */
export function lastSession({ date, minutes, weekday }: ReturnType<typeof newYork>): string {
  let session = weekday && minutes >= CLOSE ? date : later(date, -1);
  while ([0, 6].includes(new Date(session).getUTCDay())) session = later(session, -1);
  return session;
}

export type Prices = { session: string; at: string; prices: Record<string, number> };
type Usual = Record<string, { bps: number; rounds: number; wide: number }>;

/** A message and the keys that keep it from being sent twice. */
export type Told = { kind: Kind | "brief"; key: string; title: string; body: string };

/** How far the token's largest DEX pool trades from its price, in basis points either way. */
export const poolGapBps = (token: StockToken) =>
  token.pool && token.tokenPrice ? Math.abs(token.pool.price / token.tokenPrice - 1) * 10_000 : null;

/** Learns how far each token's pool usually trades from its price. Returns the ones far beyond that for a second round. */
export function learnSpreads(tokens: StockToken[], known: Usual): { usual: Usual; wide: Map<string, number> } {
  const usual: Usual = { ...known };
  const wide = new Map<string, number>();
  for (const token of tokens) {
    const { symbol } = token;
    const spreadBps = poolGapBps(token);
    if (spreadBps === null) continue;
    const before = known[symbol] ?? { bps: spreadBps, rounds: 0, wide: 0 };
    const far = before.rounds >= ROUNDS_FIRST && spreadBps >= WIDE_BPS && spreadBps >= TIMES_USUAL * before.bps;
    const weight = Math.max(1 / (before.rounds + 1), 1 / ROUNDS_DAY);
    usual[symbol] = {
      bps: before.bps + (spreadBps - before.bps) * weight,
      rounds: before.rounds + 1,
      wide: far ? before.wide + 1 : 0,
    };
    if (far && before.wide >= 1) wide.set(symbol, before.bps);
  }
  return { usual, wide };
}

const lower = (words: string) => words.charAt(0).toLowerCase() + words.slice(1);

/** Everything there is to tell about the tokens of one holder. */
export function tell(
  watcher: Pick<Watcher, "tokens" | "kinds">,
  figures: {
    tokens: Map<string, StockToken>;
    wide: Map<string, number>;
    feeds: Map<string, FeedReading>;
    actions: CorporateAction[];
    date: string;
  },
): Told[] {
  const { tokens, wide, feeds, actions, date } = figures;
  const told: Told[] = [];
  for (const symbol of watcher.tokens) {
    const token = tokens.get(symbol);
    if (!token) continue;
    if (watcher.kinds.includes("actions")) {
      for (const action of actions.filter((a) => a.symbol === symbol)) {
        const when = action.processDate === date ? "today" : "tomorrow";
        told.push({
          kind: "actions",
          key: `action ${symbol} ${action.kind} ${action.processDate}`,
          title: `${symbol} ${lower(action.kind)} ${when}`,
          body: `${action.detail ? `${action.detail}, due` : "Due"} ${day(action.processDate!)}.`,
        });
      }
    }
    const usual = wide.get(symbol);
    if (watcher.kinds.includes("spread") && usual !== undefined) {
      told.push({
        kind: "spread",
        key: `spread ${symbol} ${date}`,
        title: `${symbol} pool price drifted`,
        body: `Its DEX pool trades at ${usd(token.pool?.price ?? null)}, ${signedPct(token.pool && token.tokenPrice ? token.pool.price / token.tokenPrice - 1 : null)} from the token price of ${usd(token.tokenPrice)}. Usually the gap is about ${bps(usual)}.`,
      });
    }
    const feed = feeds.get(symbol);
    if (watcher.kinds.includes("feed") && feed && token.tokenPrice && feed.ageMinutes >= QUIET_MINUTES) {
      if (Math.abs(feed.price / token.tokenPrice - 1) >= QUIET_GAP) {
        told.push({
          kind: "feed",
          key: `feed ${symbol} ${date}`,
          title: `${symbol} price feed went quiet`,
          body: `It last updated ${age(feed.ageMinutes)} at ${usd(feed.price)}. The token price is ${usd(token.tokenPrice)}.`,
        });
      }
    }
  }
  return told;
}

const TOGETHER: Record<Kind, (n: number) => string> = {
  actions: (n) => `${n} dividends and splits are due`,
  spread: (n) => `${n} spreads opened up`,
  feed: (n) => `${n} price feeds went quiet`,
};

/** One message per kind, so a busy morning is not ten messages. */
export function bundle(told: Told[]): { keys: string[]; title: string; body: string }[] {
  return (Object.keys(TOGETHER) as Kind[]).flatMap((kind) => {
    const same = told.filter((one) => one.kind === kind);
    if (!same.length) return [];
    const keys = same.map((one) => one.key);
    if (same.length === 1) return [{ keys, title: same[0].title, body: same[0].body }];
    return [{ keys, title: TOGETHER[kind](same.length), body: `${same.map((one) => one.title).join(". ")}.` }];
  });
}

/** The tokens in the wallet, or the picked ones when it holds none. Null when there is nothing to sum up. */
export function makeBrief(
  holdings: Holding[],
  picked: string[],
  tokens: Map<string, StockToken>,
  before: Prices | null,
  actions: CorporateAction[],
  now: Date,
): Brief | null {
  const held = holdings.length > 0;
  const rows = (held ? holdings.map((h) => h.symbol) : picked).flatMap((symbol): BriefRow[] => {
    const token = tokens.get(symbol);
    if (!token) return [];
    const balance = holdings.find((h) => h.symbol === symbol)?.balance ?? null;
    const then = before?.prices[symbol];
    return [
      {
        symbol,
        balance,
        price: token.tokenPrice,
        valueUsd: balance !== null && token.tokenPrice ? balance * token.tokenPrice : null,
        change: then && token.tokenPrice ? token.tokenPrice / then - 1 : null,
      },
    ];
  });
  if (!rows.length) return null;
  const valued = rows.filter((row) => row.valueUsd !== null);
  const compared = valued.filter((row) => row.change !== null);
  const sum = (list: BriefRow[], worth: (row: BriefRow) => number) => list.reduce((total, row) => total + worth(row), 0);
  const was = sum(compared, (row) => row.valueUsd! / (1 + row.change!));
  const { date } = newYork(now);
  const symbols = new Set(rows.map((row) => row.symbol));
  return {
    at: now.toISOString(),
    since: before?.at ?? null,
    held,
    rows,
    totalUsd: valued.length ? sum(valued, (row) => row.valueUsd!) : null,
    change: was ? sum(compared, (row) => row.valueUsd!) / was - 1 : null,
    ahead: actions
      .filter((a) => symbols.has(a.symbol) && a.status === "in progress" && (a.processDate ?? "") >= date)
      .sort((a, b) => a.processDate!.localeCompare(b.processDate!))
      .slice(0, 5)
      .map((a) => ({ symbol: a.symbol, kind: a.kind, date: a.processDate!, detail: a.detail })),
  };
}

const weekdayOf = (iso: string) => new Date(iso).toLocaleDateString("en-US", { timeZone: "America/New_York", weekday: "long" });

/** The brief in a few lines, worked out from its own figures. No AI writes it. */
export function briefLines(brief: Brief): string {
  const { rows, totalUsd, change, since, ahead } = brief;
  const many = `${rows.length} Tokenized Stock${rows.length === 1 ? "" : "s"}`;
  const lines = [
    totalUsd === null
      ? `${many} you picked.`
      : `${many} worth ${usd(totalUsd)}${change !== null && since ? `, ${signedPct(change)} since ${weekdayOf(since)}` : ""}.`,
  ];
  const moved = rows
    .filter((row) => row.change !== null)
    .sort((a, b) => Math.abs(b.change!) - Math.abs(a.change!))
    .slice(0, 3);
  if (moved.length && since) {
    const list = moved.map((row) => `${row.symbol} ${signedPct(row.change)}`).join(", ");
    lines.push(rows.length === 1 ? (totalUsd === null ? `${list} since ${weekdayOf(since)}.` : "") : `Moved most${totalUsd === null ? ` since ${weekdayOf(since)}` : ""}: ${list}.`);
  }
  if (ahead.length) lines.push(`Next: ${ahead[0].symbol} ${lower(ahead[0].kind)} on ${day(ahead[0].date)}.`);
  return lines.filter(Boolean).join(" ");
}

/** For the page, at any time of the day. */
export async function briefFor(wallet: `0x${string}`, picked: string[]): Promise<Brief | null> {
  const [tokens, holdings, actions, before] = await Promise.all([
    getStockTokens(),
    getHoldings(wallet),
    getCorporateActions().catch(() => []),
    book("recall", "prices") as Promise<Prices | null>,
  ]);
  return makeBrief(holdings, picked, new Map(tokens.map((t) => [t.symbol, t])), before, actions, new Date());
}

/** Runs every five minutes. Says what it did, for the log. */
export async function round(now = new Date()) {
  const clock = newYork(now);
  const { date, minutes, weekday } = clock;
  const list = await getStockTokens();
  const tokens = new Map(list.map((token) => [token.symbol, token]));
  const newest = Math.max(...list.map((token) => Date.parse(token.priceAt ?? "") || 0));
  const quoted = now.getTime() - newest < QUOTE_MINUTES * MINUTE;
  // The first minutes and the last are wide by nature.
  const trading = weekday && quoted && minutes >= OPEN + 15 && minutes < CLOSE - 5;
  const morning = minutes >= MORNING;

  const session = lastSession(clock);
  let before = (await book("recall", "prices")) as Prices | null;
  if (before?.session !== session && !(weekday && minutes >= OPEN && minutes < CLOSE)) {
    const prices = Object.fromEntries(list.flatMap((token) => (token.tokenPrice ? [[token.symbol, token.tokenPrice]] : [])));
    before = { session, at: new Date(newest || now).toISOString(), prices };
    await book("remember", "prices", before);
  }
  let wide = new Map<string, number>();
  if (trading) {
    const learned = learnSpreads(list, ((await book("recall", "spreads")) as Usual | null) ?? {});
    wide = learned.wide;
    await book("remember", "spreads", learned.usual);
  }

  const watchers = await book("all");
  const did = { watchers: watchers.length, told: 0, sent: 0, left: 0 };
  if (!watchers.length) return did;

  const actions = morning ? await getCorporateActions().catch(() => []) : [];
  const due = actions.filter((a) => a.status === "in progress" && (a.processDate === date || a.processDate === later(date, 1)));
  const followed = [...new Set(watchers.flatMap((w) => (w.kinds.includes("feed") ? w.tokens : [])))];
  const feeds = trading && followed.length ? await getFeedReadings(followed).catch(() => new Map<string, FeedReading>()) : new Map<string, FeedReading>();
  const keys = await book("keys");
  let requests = 0;

  for (const watcher of watchers) {
    const { wallet } = watcher;
    if (now.getTime() - watcher.seenAt > KEPT_DAYS * 864e5) {
      await book("stop", wallet);
      continue;
    }
    const messages = bundle(
      tell(watcher, { tokens, wide, feeds, actions: due, date }).filter((one) => !(one.key in watcher.said)),
    );
    const briefKey = `brief ${date}`;
    const wantsBrief = watcher.brief && weekday && quoted && morning && minutes < OPEN && !(briefKey in watcher.said);
    if (!messages.length && !wantsBrief) continue;
    if (requests >= MOST_REQUESTS) {
      did.left++;
      continue;
    }
    // Once a day: whoever no longer holds enough is told nothing until that changes.
    let holds = watcher.holds;
    if (watcher.checkedOn !== date) {
      requests++;
      const held = await readHolder(wallet as `0x${string}`).catch(() => null);
      if (held) {
        holds = held.level !== null;
        await book("checked", wallet, date, holds);
      }
    }
    if (!holds) continue;
    if (wantsBrief) {
      requests++;
      const holdings = await getHoldings(wallet as `0x${string}`).catch(() => null);
      const brief = holdings && makeBrief(holdings, watcher.tokens, tokens, before, actions, now);
      if (brief) messages.unshift({ keys: [briefKey], title: "Your morning brief", body: briefLines(brief) });
    }
    for (const { keys: said, title, body } of messages) {
      const note: Note = { at: now.toISOString(), title, body };
      if (!(await book("say", wallet, said, date, note))) continue;
      did.told++;
      for (const browser of watcher.browsers) {
        requests++;
        const went = await push(browser, { title, body, tag: said[0] }, keys);
        if (went === "sent") did.sent++;
        if (went === "gone") await book("dropBrowser", wallet, browser.endpoint);
      }
    }
  }
  return did;
}
