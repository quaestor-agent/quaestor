"use client";

import { createContext, use, useCallback, useMemo, useRef, useState } from "react";

import { useWallet } from "@/components/wallet-provider";
import type { AskErrorCode, AskEvent, Reading } from "@/lib/types";

export type Turn = {
  id: string;
  question: string;
  attached: string[];
  reading: Reading | null;
  answer: string;
  status: "reading" | "answering" | "done" | "stopped" | "error";
  error?: { code: AskErrorCode; message: string };
};

type Ask = {
  turns: Turn[];
  busy: boolean;
  attached: string[];
  attach: (symbol: string) => void;
  detach: (symbol: string) => void;
  send: (question: string) => void;
  retry: () => void;
  stop: () => void;
  clear: () => void;
  open: boolean;
  setOpen: (open: boolean) => void;
};

const AskContext = createContext<Ask | null>(null);

export function useAsk() {
  const ask = use(AskContext);
  if (!ask) throw new Error("useAsk needs AskProvider");
  return ask;
}

export function AskProvider({ children }: { children: React.ReactNode }) {
  const [turns, setTurns] = useState<Turn[]>([]);
  const [attached, setAttached] = useState<string[]>([]);
  const [open, setOpen] = useState(false);
  const request = useRef<AbortController | null>(null);
  const { address, pass, limits } = useWallet();

  const busy = turns.some((turn) => turn.status === "reading" || turn.status === "answering");

  const run = useCallback(
    async (question: string, symbols: string[], before: Turn[]) => {
      const controller = new AbortController();
      request.current = controller;
      const id = crypto.randomUUID();
      setTurns([
        ...before,
        { id, question, attached: symbols, reading: null, answer: "", status: "reading" },
      ]);
      const change = (next: (turn: Turn) => Partial<Turn>) =>
        setTurns((all) => all.map((turn) => (turn.id === id ? { ...turn, ...next(turn) } : turn)));
      const apply = (event: AskEvent) => {
        if (event.type === "reading") change(() => ({ reading: event.reading, status: "answering" }));
        if (event.type === "text") change((turn) => ({ answer: turn.answer + event.text }));
        if (event.type === "done") change(() => ({ status: "done" }));
        if (event.type === "error")
          change(() => ({ status: "error", error: { code: event.code, message: event.message } }));
      };

      try {
        const response = await fetch("/api/ask", {
          method: "POST",
          headers: { "content-type": "application/json" },
          signal: controller.signal,
          body: JSON.stringify({
            question,
            attached: symbols,
            wallet: address ?? undefined,
            pass: pass ?? undefined,
            history: before
              .filter((turn) => turn.answer)
              .slice(-limits.remembers)
              .map((turn) => ({ question: turn.question, answer: turn.answer.slice(0, 8000) })),
          }),
        });
        // Not the agent's own reply: Cloudflare answers for it once the site is over its limit for the day.
        if (!/json/.test(response.headers.get("content-type") ?? "")) {
          change(() => ({
            status: "error",
            error: { code: "busy", message: "The agent cannot take more questions right now. The pages still work. Try again later." },
          }));
          return;
        }
        if (!response.body) throw new Error("empty response");
        const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
        let rest = "";
        for (;;) {
          const { done, value } = await reader.read();
          rest += value ?? "";
          const lines = rest.split("\n");
          rest = lines.pop()!;
          for (const line of lines) if (line) apply(JSON.parse(line));
          if (done) break;
        }
        if (rest) apply(JSON.parse(rest));
        // A stream that ends without "done" or "error" was cut by the network.
        change((turn) =>
          turn.status === "reading" || turn.status === "answering"
            ? { status: "error", error: { code: "failed", message: "The connection dropped before the answer ended." } }
            : {},
        );
      } catch {
        change(() =>
          controller.signal.aborted
            ? { status: "stopped" }
            : { status: "error", error: { code: "failed", message: "The answer did not arrive. Check your connection and try again." } },
        );
      }
    },
    [address, pass, limits],
  );

  const value = useMemo<Ask>(
    () => ({
      turns,
      busy,
      attached,
      attach: (symbol) =>
        setAttached((all) =>
          all.includes(symbol) || all.length >= limits.tokens ? all : [...all, symbol],
        ),
      detach: (symbol) => setAttached((all) => all.filter((s) => s !== symbol)),
      send: (question) => {
        const text = question.trim();
        if (!text || busy) return;
        setAttached([]);
        void run(text, attached, turns);
      },
      retry: () => {
        const last = turns.at(-1);
        if (last && !busy) void run(last.question, last.attached, turns.slice(0, -1));
      },
      stop: () => request.current?.abort(),
      clear: () => {
        request.current?.abort();
        setTurns([]);
      },
      open,
      setOpen,
    }),
    [turns, busy, attached, open, run, limits],
  );

  return <AskContext value={value}>{children}</AskContext>;
}
