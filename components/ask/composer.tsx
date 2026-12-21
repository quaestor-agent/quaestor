"use client";

import { ArrowUp, Plus, Square, X } from "lucide-react";
import { useRef, useState } from "react";

import { useAsk } from "@/components/ask/ask-provider";
import { TokenPicker } from "@/components/token-picker";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export function Composer({ id, autoFocus, className }: { id: string; autoFocus?: boolean; className?: string }) {
  const { send, stop, busy, attached, attach, detach } = useAsk();
  const [text, setText] = useState("");
  const [picking, setPicking] = useState(false);
  const input = useRef<HTMLTextAreaElement>(null);

  const submit = () => {
    if (!text.trim() || busy) return;
    send(text);
    setText("");
  };

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
      className={cn(
        "beam relative border bg-card transition-colors focus-within:border-foreground/30",
        className,
      )}
    >
      {attached.length > 0 && (
        <ul className="flex flex-wrap gap-1.5 px-3 pt-3" aria-label="Tokens to read">
          {attached.map((symbol) => (
            <li key={symbol}>
              <button
                type="button"
                onClick={() => detach(symbol)}
                aria-label={`Remove ${symbol}`}
                className="flex h-7 items-center gap-1 bg-secondary px-2 font-mono text-xs hover:bg-accent"
              >
                {symbol} <X className="size-3.5 text-muted-foreground" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <label htmlFor={id} className="sr-only">
        Your question
      </label>
      <textarea
        ref={input}
        id={id}
        rows={1}
        maxLength={1000}
        autoFocus={autoFocus}
        value={text}
        placeholder="Ask about a Tokenized Stock or the chain"
        onChange={(event) => setText(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
            event.preventDefault();
            submit();
          }
        }}
        className="field-sizing-content block max-h-40 min-h-12 w-full resize-none bg-transparent px-4 pt-3.5 pb-1 text-base outline-none placeholder:text-muted-foreground"
      />
      <div className="flex items-center justify-between p-2">
        <Button type="button" variant="ghost" className="h-9 text-muted-foreground" onClick={() => setPicking(true)}>
          <Plus /> Add a token
        </Button>
        {busy ? (
          <Button type="button" size="icon-lg" onClick={stop} aria-label="Stop the answer">
            <Square className="fill-current" />
          </Button>
        ) : (
          <Button type="submit" size="icon-lg" disabled={!text.trim()} aria-label="Ask">
            <ArrowUp />
          </Button>
        )}
      </div>
      <TokenPicker
        open={picking}
        onOpenChange={setPicking}
        description="The agent reads the tokens you add before it answers."
        onPick={(symbol) => {
          attach(symbol);
          requestAnimationFrame(() => input.current?.focus());
        }}
      />
    </form>
  );
}
