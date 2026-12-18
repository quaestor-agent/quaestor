"use client";

import { Maximize2, Trash2, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { useAsk } from "@/components/ask/ask-provider";
import { Composer } from "@/components/ask/composer";
import { Conversation } from "@/components/ask/conversation";
import { Mark } from "@/components/mark";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { site } from "@/lib/site";

/** The agent, one click away on every page except its own. */
export function AskPanel() {
  const { open, setOpen, turns, clear } = useAsk();
  if (usePathname() === "/ask") return null;
  return (
    <>
      <Button
        size="icon"
        onClick={() => setOpen(true)}
        aria-label={`Ask ${site.name}`}
        className="fixed right-4 bottom-4 z-40 size-12 shadow-lg shadow-black/60 sm:right-6 sm:bottom-6"
      >
        <Mark className="size-7" />
      </Button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent showCloseButton={false} className="gap-0 bg-background data-[side=right]:w-full data-[side=right]:sm:max-w-xl">
          <header className="flex items-center gap-3 border-b px-4 py-3">
            <Mark className="size-7" />
            <div className="mr-auto">
              <SheetTitle>Ask {site.name}</SheetTitle>
              <SheetDescription>It does not trade and holds no keys.</SheetDescription>
            </div>
            {turns.length > 0 && (
              <Button variant="ghost" size="icon-lg" onClick={clear} aria-label="Clear the conversation">
                <Trash2 />
              </Button>
            )}
            <Button variant="ghost" size="icon-lg" asChild>
              <Link href="/ask" onClick={() => setOpen(false)} aria-label="Open the full page">
                <Maximize2 />
              </Link>
            </Button>
            <Button variant="ghost" size="icon-lg" onClick={() => setOpen(false)} aria-label="Close">
              <X />
            </Button>
          </header>
          <Conversation className="min-h-0 flex-1 p-4" />
          <div className="p-4 pt-2">
            <Composer id="ask-panel-question" autoFocus />
            <p className="mt-2.5 text-xs text-muted-foreground">It can be wrong. Nothing it says is financial advice.</p>
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}
