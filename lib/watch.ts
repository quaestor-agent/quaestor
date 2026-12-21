/** Alerts and the morning brief for $QUA holders. This file is shared by the page and the server. */

export const KINDS = [
  { id: "actions", title: "Dividends and splits", text: "The morning before one is due." },
  { id: "spread", title: "A pool price drifts", text: "In market hours, when the DEX pool trades three times further than usual from the token price." },
  { id: "feed", title: "A price feed goes quiet", text: "In market hours, when it has not followed the price for two hours." },
] as const;

export type Kind = (typeof KINDS)[number]["id"];

/** What a holder picked. */
export type Settings = { tokens: string[]; kinds: Kind[]; brief: boolean };
export const DEFAULTS: Settings = { tokens: [], kinds: KINDS.map((kind) => kind.id), brief: true };

/** One message, as it was sent and as the page lists it. */
export type Note = { at: string; title: string; body: string };

export type BriefRow = {
  symbol: string;
  /** Null for a token that was picked but is not in the wallet. */
  balance: number | null;
  price: number | null;
  valueUsd: number | null;
  /** As a fraction, since `since`. Null when there is no earlier price. */
  change: number | null;
};

export type Brief = {
  at: string;
  /** When the prices it compares with were taken. */
  since: string | null;
  /** True for the tokens in the wallet, false for the picked ones. */
  held: boolean;
  rows: BriefRow[];
  totalUsd: number | null;
  change: number | null;
  ahead: { symbol: string; kind: string; date: string; detail: string }[];
};

/** Where a browser takes its messages. */
export type Subscription = { endpoint: string; p256dh: string; auth: string };

/** What the page gets back. */
export type WatchReply = {
  settings: Settings;
  /** The addresses of the browsers that get messages, so a browser can tell whether it is one of them. */
  browsers: string[];
  notes: Note[];
  /** Left out when nothing in it changed. */
  brief?: Brief | null;
  /** The public key a browser needs to sign up for messages. */
  key: string;
  /** How the first message to a new browser went. */
  sent?: "sent" | "gone" | "failed";
};

/** Settings nobody came back to are thrown away after this. Named on the Privacy page. */
export const KEPT_DAYS = 90;
export const MOST_BROWSERS = 5;
