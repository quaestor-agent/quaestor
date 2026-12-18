"use client";

import { ArrowUpRight } from "lucide-react";

import { useAsk } from "@/components/ask/ask-provider";

/** A ready question. Pressing it opens the agent and asks it. */
export function AskThis({ question }: { question: string }) {
  const { send, setOpen, busy } = useAsk();
  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => {
        setOpen(true);
        send(question);
      }}
      className="group flex w-full items-start justify-between gap-4 py-4 text-left text-foreground hover:underline hover:underline-offset-4"
    >
      {question}
      <ArrowUpRight
        aria-hidden
        className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
      />
    </button>
  );
}
