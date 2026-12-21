"use client";

import { Plus } from "lucide-react";

import { useAsk } from "@/components/ask/ask-provider";
import { Composer } from "@/components/ask/composer";
import { Conversation } from "@/components/ask/conversation";
import { Button } from "@/components/ui/button";

export function AskDesk() {
  const { turns, clear } = useAsk();
  return (
    <div>
      <div className="mx-auto flex h-[calc(100dvh-4rem)] max-w-3xl flex-col px-4 pt-8 pb-4 sm:px-6 sm:pt-12">
        <div className="flex items-end justify-between gap-4 pb-6">
          <h1 className="font-heading text-4xl leading-tight sm:text-5xl">Ask the agent</h1>
          {turns.length > 0 && (
            <Button variant="outline" className="h-9 px-3" onClick={clear}>
              <Plus /> New conversation
            </Button>
          )}
        </div>
        <Conversation className="min-h-0 flex-1 pb-6" />
        <Composer id="ask-question" autoFocus />
        <p className="pt-3 text-center text-xs text-muted-foreground">
          It can be wrong. Nothing it says is financial advice.
        </p>
      </div>
    </div>
  );
}
