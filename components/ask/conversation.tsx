"use client";

import { RotateCcw } from "lucide-react";
import { useEffect, useRef } from "react";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";

import { useAsk, type Turn } from "@/components/ask/ask-provider";
import { ReadingCard } from "@/components/ask/reading-card";
import { Mark } from "@/components/mark";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const STARTERS = [
  "Why is one NVDA token worth more than one NVDA share?",
  "Which Tokenized Stocks moved the most today?",
  "How busy is Base today?",
  "Is the TSLA pool price close to the token price?",
];

export function Conversation({ className }: { className?: string }) {
  const { turns, send, busy } = useAsk();
  const box = useRef<HTMLDivElement>(null);
  const pinned = useRef(true);

  // Follow the answer down unless the reader has scrolled up.
  useEffect(() => {
    if (pinned.current && box.current) box.current.scrollTop = box.current.scrollHeight;
  }, [turns]);

  return (
    <div
      ref={box}
      onScroll={(event) => {
        const el = event.currentTarget;
        pinned.current = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
      }}
      className={cn("overflow-y-auto overscroll-contain", className)}
    >
      {turns.length === 0 ? (
        <div className="flex min-h-full flex-col justify-end gap-5">
          <p className="max-w-[46ch] text-muted-foreground">
            Name a Tokenized Stock or ask about the chain. The figures are read first, and you see every one of them next to
            the answer.
          </p>
          <ul className="divide-y border-y">
            {STARTERS.map((question) => (
              <li key={question}>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => send(question)}
                  className="w-full py-3 text-left transition-colors hover:text-foreground hover:underline hover:underline-offset-4"
                >
                  {question}
                </button>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="space-y-10">
          {turns.map((turn, i) => (
            <TurnView key={turn.id} turn={turn} last={i === turns.length - 1} />
          ))}
        </div>
      )}
    </div>
  );
}

function TurnView({ turn, last }: { turn: Turn; last: boolean }) {
  const { retry } = useAsk();
  const { status, error } = turn;
  return (
    <article className="space-y-4">
      <p className="ml-auto w-fit max-w-[85%] bg-secondary px-4 py-2.5 whitespace-pre-wrap">
        {turn.question}
      </p>
      {status === "reading" && <Waiting>Reading Base…</Waiting>}
      {turn.reading && <ReadingCard reading={turn.reading} />}
      {status === "answering" && !turn.answer && <Waiting>Writing the answer…</Waiting>}
      <div aria-live="polite" aria-busy={status === "answering"}>
        {turn.answer && (
          <div className="answer">
            <Markdown
              remarkPlugins={[remarkGfm]}
              components={{
                a: ({ children, href }) => (
                  <a href={href} target="_blank" rel="noreferrer nofollow">
                    {children}
                  </a>
                ),
                img: () => null,
                table: ({ children }) => (
                  <div className="overflow-x-auto">
                    <table>{children}</table>
                  </div>
                ),
              }}
            >
              {turn.answer}
            </Markdown>
          </div>
        )}
        {(error || status === "stopped") && (
          <div className="flex flex-wrap items-center gap-3 text-sm text-muted-foreground">
            <p>{error?.message ?? "Stopped."}</p>
            {last && error?.code !== "not_connected" && (
              <Button variant="outline" size="sm" onClick={retry}>
                <RotateCcw /> Ask again
              </Button>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

function Waiting({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-center gap-2.5 text-sm text-muted-foreground" role="status">
      <Mark moving className="size-5" /> {children}
    </p>
  );
}
