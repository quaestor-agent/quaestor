"use client";

import { ArrowUp, Plus, Square, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useAsk } from "@/components/ask/ask-provider";
import { Button } from "@/components/ui/button";
import {
  CommandDialog,
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { usd } from "@/lib/format";
import { get } from "@/lib/get";
import type { StockToken } from "@/lib/types";
import { cn } from "@/lib/utils";

export function Composer({ id, autoFocus, className }: { id: string; autoFocus?: boolean; className?: string }) {
  const { send, stop, busy, attached, detach } = useAsk();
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
        placeholder="Ask about a Stock Token or the chain"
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
        onPicked={() => requestAnimationFrame(() => input.current?.focus())}
      />
    </form>
  );
}

function TokenPicker({
  open,
  onOpenChange,
  onPicked,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPicked: () => void;
}) {
  const { attach } = useAsk();
  const [tokens, setTokens] = useState<StockToken[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (!open || tokens) return;
    const controller = new AbortController();
    get<StockToken[]>("/api/tokens", controller.signal)
      .then((list) => {
        setTokens(list);
        setFailed(false);
      })
      .catch(() => !controller.signal.aborted && setFailed(true));
    return () => controller.abort();
  }, [open, tokens]);

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Add a Stock Token"
      description="The agent reads the tokens you add before it answers."
    >
      <Command>
        <CommandInput placeholder="Search by ticker or company" />
        <CommandList>
          <CommandEmpty>
            {failed
              ? "The token list did not arrive. Close this and open it again."
              : tokens
                ? "No Stock Token matches that."
                : "Reading the list…"}
          </CommandEmpty>
          {tokens && (
            <CommandGroup heading={`${tokens.length} Stock Tokens`}>
              {tokens.map((token) => (
                <CommandItem
                  key={token.symbol}
                  value={`${token.symbol} ${token.name}`}
                  onSelect={() => {
                    attach(token.symbol);
                    onOpenChange(false);
                    onPicked();
                  }}
                >
                  <span className="w-14 font-medium">{token.symbol}</span>
                  <span className="truncate text-muted-foreground">{token.name}</span>
                  <span className="ml-auto font-mono text-xs">{usd(token.tokenPrice)}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          )}
        </CommandList>
      </Command>
    </CommandDialog>
  );
}
