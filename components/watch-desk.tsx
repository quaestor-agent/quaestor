"use client";

import { Bell, BellOff, Check, Plus, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { TokenPicker } from "@/components/token-picker";
import { Button } from "@/components/ui/button";
import { WalletButton } from "@/components/wallet-button";
import { useWallet } from "@/components/wallet-provider";
import { day, num, signedPct, usd } from "@/lib/format";
import { MOST, type Pass, qua } from "@/lib/qua";
import { site } from "@/lib/site";
import { type Brief, KINDS, type Settings, type WatchReply } from "@/lib/watch";

const heading = "font-heading text-3xl leading-tight";
const quiet = "leading-relaxed text-muted-foreground";

const moment = (iso: string) =>
  `${new Date(iso).toLocaleString("en-US", { timeZone: "America/New_York", weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })} ET`;

async function ask(body: object): Promise<WatchReply> {
  const response = await fetch("/api/watch", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  const reply = await response.json().catch(() => null);
  if (!response.ok || !reply) throw new Error(reply?.message ?? "The site did not answer. Try again in a moment.");
  return reply as WatchReply;
}

/** Picks what is shown: a way in, or the settings of a holder. */
export function WatchDesk() {
  const { address, pass, holder, signing, signIn } = useWallet();
  if (address && pass && holder && typeof holder === "object" && holder.level !== null) {
    return <Settled key={address} pass={pass} />;
  }
  const [title, text, way] = !address
    ? [
        "Connect your wallet",
        `Alerts and the brief are for ${site.ticker} holders, from ${num(qua.levels[0].hold)} ${site.ticker}. Connect the wallet that holds it, then sign in.`,
        <WalletButton key="connect" label="Connect wallet" variant="default" className="h-11 px-5 text-base" />,
      ]
    : holder === null
      ? [
          "Sign in",
          "Sign one message to show this wallet is yours. It costs nothing and moves nothing.",
          <Button key="sign" className="h-11 px-5 text-base" disabled={signing} onClick={() => void signIn()}>
            {signing ? "Check your wallet" : "Sign in"}
          </Button>,
        ]
      : holder === "reading"
        ? ["One moment", `Reading your ${site.ticker}…`, null]
        : holder === "failed"
          ? ["Not read", `Your ${site.ticker} did not arrive. Reload the page to try again.`, null]
          : [
              "Not enough yet",
              `This wallet holds ${num(Math.floor(holder.balance))} ${site.ticker}. Alerts and the brief open from ${num(qua.levels[0].hold)}.`,
              null,
            ];
  return (
    <div className="border bg-card px-6 py-12 sm:px-10">
      <h2 className={heading}>{title}</h2>
      <p className={`mt-3 max-w-[52ch] ${quiet}`}>{text}</p>
      {way && <div className="mt-7">{way}</div>}
    </div>
  );
}

function Settled({ pass }: { pass: Pass }) {
  const [reply, setReply] = useState<WatchReply | null>(null);
  const [brief, setBrief] = useState<Brief | null | undefined>(undefined);
  const [failed, setFailed] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  /** Goes up when everything was deleted, so the button for this browser looks again. */
  const [again, setRound] = useState(0);
  /** Saves go one after another, so that an older one never lands last. */
  const line = useRef<Promise<unknown>>(Promise.resolve());
  const waiting = useRef(0);

  /** While newer changes are still on their way, the settings on the page are right and those in the reply are old. */
  const take = useCallback((next: WatchReply) => {
    setReply((now) => (now && waiting.current > 0 ? { ...next, settings: now.settings } : next));
    if (next.brief !== undefined) setBrief(next.brief);
  }, []);

  useEffect(() => {
    let shown = true;
    ask({ pass, do: "read" })
      .then((next) => shown && take(next))
      .catch((error: Error) => shown && setFailed(error.message));
    return () => {
      shown = false;
    };
  }, [pass, take]);

  const save = useCallback(
    (change: object) => {
      waiting.current++;
      const saved = line.current.then(() => ask({ pass, do: "save", ...change })).finally(() => waiting.current--);
      line.current = saved.catch(() => {});
      return saved.then(
        (next) => {
          take(next);
          return next;
        },
        (error: Error) => {
          toast("Not saved", { description: error.message });
          // Show what the server has instead of a change that is not there.
          if (!waiting.current) ask({ pass, do: "read" }).then(take, () => {});
          return null;
        },
      );
    },
    [pass, take],
  );

  const forget = async () => {
    const worker = await navigator.serviceWorker?.getRegistration("/").catch(() => undefined);
    await (await worker?.pushManager.getSubscription())?.unsubscribe().catch(() => false);
    const gone = line.current.then(() => ask({ pass, do: "stop" }));
    line.current = gone.catch(() => {});
    try {
      await gone;
      take(await ask({ pass, do: "read" }));
      setRound((n) => n + 1);
      toast("Deleted", { description: "You get no more messages." });
    } catch (error) {
      toast("Not deleted", { description: (error as Error).message });
    }
  };

  if (failed) {
    return (
      <div className="border bg-card px-6 py-12 sm:px-10">
        <h2 className={heading}>Not read</h2>
        <p className={`mt-3 ${quiet}`}>{failed}</p>
      </div>
    );
  }
  if (!reply) return <p className={quiet}>Reading your settings…</p>;

  const { settings, browsers, notes, key } = reply;
  const set = (change: Partial<Settings>) => {
    const next = { ...settings, ...change };
    setReply({ ...reply, settings: next });
    void save({ settings: next });
  };

  return (
    <div className="grid grid-cols-1 gap-x-16 gap-y-14 lg:grid-cols-[1fr_1.15fr]">
      <div className="space-y-12">
        <section>
          <h2 className={heading}>Messages</h2>
          <p className={`mt-3 ${quiet}`}>Sent by your browser, also when this site is closed. Nobody needs your email.</p>
          <ThisBrowser key={again} vapid={key} browsers={browsers} save={save} />
        </section>

        <section>
          <h2 className={heading}>Alerts</h2>
          <p className={`mt-3 ${quiet}`}>Pick up to {MOST.tokens} Tokenized Stocks to keep an eye on.</p>
          <ul className="mt-5 flex flex-wrap gap-1.5" aria-label="Tokens watched">
            {settings.tokens.map((symbol) => (
              <li key={symbol}>
                <button
                  type="button"
                  onClick={() => set({ tokens: settings.tokens.filter((s) => s !== symbol) })}
                  aria-label={`Stop watching ${symbol}`}
                  className="flex h-9 items-center gap-1.5 bg-secondary px-2.5 font-mono text-sm hover:bg-accent"
                >
                  {symbol} <X className="size-3.5 text-muted-foreground" />
                </button>
              </li>
            ))}
            <li>
              <Button
                variant="outline"
                className="h-9 px-3"
                disabled={settings.tokens.length >= MOST.tokens}
                onClick={() => setPicking(true)}
              >
                <Plus /> Add a token
              </Button>
            </li>
          </ul>
          <div className="mt-6 border-b">
            {KINDS.map(({ id, title, text }) => (
              <Switch
                key={id}
                title={title}
                text={text}
                on={settings.kinds.includes(id)}
                onChange={(on) => set({ kinds: KINDS.map((k) => k.id).filter((k) => (k === id ? on : settings.kinds.includes(k))) })}
              />
            ))}
          </div>
        </section>

        <section>
          <h2 className={heading}>Morning brief</h2>
          <div className="mt-5 border-b">
            <Switch
              title="Every trading day at 9:00 AM ET"
              text="Half an hour before the US market opens. It covers the Tokenized Stocks in your wallet, or the ones you picked when it holds none."
              on={settings.brief}
              onChange={(on) => set({ brief: on })}
            />
          </div>
        </section>
      </div>

      <div className="space-y-12">
        <BriefNow brief={brief} />
        <section>
          <h2 className={heading}>Latest messages</h2>
          {notes.length ? (
            <ul className="mt-5 border-b">
              {notes.map((note) => (
                <li key={note.at + note.title} className="border-t py-4">
                  <p className="flex flex-wrap items-baseline justify-between gap-x-4">
                    <span className="font-medium">{note.title}</span>
                    <span className="text-sm text-muted-foreground">{moment(note.at)}</span>
                  </p>
                  <p className={`mt-1 ${quiet}`}>{note.body}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className={`mt-3 ${quiet}`}>Nothing yet. What is sent to you is also listed here.</p>
          )}
        </section>
      </div>

      <p className={`border-t pt-6 lg:col-span-2 ${quiet}`}>
        Your wallet address, these settings and the latest messages are kept on this site&rsquo;s server.{" "}
        <button type="button" onClick={() => void forget()} className="text-foreground underline underline-offset-4">
          Delete them and stop all messages
        </button>
      </p>

      <TokenPicker
        open={picking}
        onOpenChange={setPicking}
        description="You are told when something happens with the tokens you add."
        onPick={(symbol) => {
          if (!settings.tokens.includes(symbol)) set({ tokens: [...settings.tokens, symbol] });
        }}
      />
    </div>
  );
}

function Switch({ title, text, on, onChange }: { title: string; text: string; on: boolean; onChange: (on: boolean) => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => onChange(!on)}
      className="group flex w-full items-start justify-between gap-6 border-t py-4 text-left"
    >
      <span>
        <span className="font-medium">{title}</span>
        <span className={`mt-1 block ${quiet}`}>{text}</span>
      </span>
      <span
        aria-hidden
        className={`mt-1 flex size-5 shrink-0 items-center justify-center border transition-colors ${on ? "border-foreground bg-foreground text-background" : "border-input group-hover:border-muted-foreground"}`}
      >
        {on && <Check className="size-4" />}
      </span>
    </button>
  );
}

const bytes = (key: string) =>
  Uint8Array.from(atob(key.replaceAll("-", "+").replaceAll("_", "/")), (letter) => letter.charCodeAt(0));
const letters = (buffer: ArrayBuffer | null) =>
  btoa(String.fromCharCode(...new Uint8Array(buffer ?? new ArrayBuffer(0))))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "");

/** Turns messages on or off in the browser the page is open in. */
function ThisBrowser({
  vapid,
  browsers,
  save,
}: {
  vapid: string;
  browsers: string[];
  save: (change: object) => Promise<WatchReply | null>;
}) {
  const [able, setAble] = useState<boolean | null>(null);
  const [mine, setMine] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let shown = true;
    const look = async () => {
      const can = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
      const worker = can ? await navigator.serviceWorker.getRegistration("/").catch(() => undefined) : undefined;
      const signed = await worker?.pushManager.getSubscription().catch(() => null);
      if (!shown) return;
      setAble(can);
      setMine(signed?.endpoint ?? null);
    };
    void look();
    return () => {
      shown = false;
    };
  }, []);

  const on = mine !== null && browsers.includes(mine);

  const turnOn = async () => {
    setBusy(true);
    try {
      if ((await Notification.requestPermission()) !== "granted") {
        toast("Messages are blocked in this browser", {
          description: "Allow notifications for this site in the browser's settings, then try again.",
        });
        return;
      }
      await navigator.serviceWorker.register("/sw.js");
      const worker = await navigator.serviceWorker.ready;
      const options = { userVisibleOnly: true, applicationServerKey: bytes(vapid) };
      const signed = await worker.pushManager.subscribe(options).catch(async () => {
        // Signed up with an earlier key: that one has to go first.
        await (await worker.pushManager.getSubscription())?.unsubscribe();
        return worker.pushManager.subscribe(options);
      });
      const reply = await save({
        browser: { endpoint: signed.endpoint, p256dh: letters(signed.getKey("p256dh")), auth: letters(signed.getKey("auth")) },
      });
      if (!reply) return;
      setMine(signed.endpoint);
      if (reply.sent && reply.sent !== "sent") {
        toast("The first message did not go through", { description: "Turn messages off and on again, or use another browser." });
      }
    } catch (error) {
      console.error(error);
      toast("This browser did not sign up", { description: "Some browsers have messages turned off. Try Chrome, Edge or Firefox." });
    } finally {
      setBusy(false);
    }
  };

  const turnOff = async () => {
    setBusy(true);
    const worker = await navigator.serviceWorker.getRegistration("/").catch(() => undefined);
    await (await worker?.pushManager.getSubscription())?.unsubscribe().catch(() => false);
    await save({ drop: mine });
    setMine(null);
    setBusy(false);
  };

  if (able === false) {
    return (
      <p className={`mt-5 border-y py-4 ${quiet}`}>
        This browser cannot take messages. Chrome, Edge and Firefox on a computer can. Until then they are listed on this page.
      </p>
    );
  }
  return (
    <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-3 border-y py-4">
      <Button variant={on ? "outline" : "default"} className="h-11 px-5 text-base" disabled={busy || able === null} onClick={on ? turnOff : turnOn}>
        {on ? <BellOff /> : <Bell />} {on ? "Turn off here" : "Turn on in this browser"}
      </Button>
      <p className={quiet}>
        {on ? "On in this browser." : browsers.length ? `On in ${browsers.length} other browser${browsers.length === 1 ? "" : "s"}.` : "Off."}
      </p>
    </div>
  );
}

function BriefNow({ brief }: { brief: Brief | null | undefined }) {
  return (
    <section>
      <h2 className={heading}>Your brief right now</h2>
      {brief === undefined ? (
        <p className={`mt-3 ${quiet}`}>The figures did not arrive. Reload the page to try again.</p>
      ) : brief === null ? (
        <p className={`mt-3 ${quiet}`}>This wallet holds no Tokenized Stocks. Add tokens to your alerts and the brief covers those.</p>
      ) : (
        <>
          <p className={`mt-3 ${quiet}`}>
            {brief.held ? "The Tokenized Stocks in your wallet." : "The Tokenized Stocks you picked."}
            {brief.since && ` Changes are since ${moment(brief.since)}.`}
          </p>
          {brief.totalUsd !== null && (
            <p className="mt-6 font-heading text-4xl tabular-nums">
              {usd(brief.totalUsd)}
              {brief.change !== null && <span className="ml-4 text-xl text-muted-foreground">{signedPct(brief.change)}</span>}
            </p>
          )}
          <div className="mt-5 overflow-x-auto">
            <table className="ledger [&_tr>*]:pr-4">
              <thead>
                <tr>
                  <th>Token</th>
                  {brief.held && <th className="num">Amount</th>}
                  <th className="num">Price</th>
                  {brief.held && <th className="num">Value</th>}
                  <th className="num">Change</th>
                </tr>
              </thead>
              <tbody>
                {brief.rows.map((row) => (
                  <tr key={row.symbol}>
                    <th scope="row">{row.symbol}</th>
                    {brief.held && <td className="num">{(row.balance ?? 0).toLocaleString("en-US", { maximumFractionDigits: 4 })}</td>}
                    <td className="num">{usd(row.price)}</td>
                    {brief.held && <td className="num">{usd(row.valueUsd)}</td>}
                    <td className="num">{row.change === null ? "—" : signedPct(row.change)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {brief.ahead.length > 0 && (
            <dl className="mt-8 border-b text-sm">
              {brief.ahead.map((next) => (
                <div key={next.symbol + next.date + next.kind} className="flex justify-between gap-4 border-t py-3">
                  <dt>
                    {next.symbol} <span className="text-muted-foreground">{next.kind.toLowerCase()}</span>
                  </dt>
                  <dd className="text-muted-foreground">
                    {next.detail && `${next.detail}, `}
                    {day(next.date)}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </>
      )}
    </section>
  );
}
