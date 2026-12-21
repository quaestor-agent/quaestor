"use client";

import { useEffect, useState } from "react";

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

/** A search through every Tokenized Stock. The list is fetched the first time it opens. */
export function TokenPicker({
  open,
  onOpenChange,
  onPick,
  description,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onPick: (symbol: string) => void;
  description: string;
}) {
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
      title="Add a Tokenized Stock"
      description={description}
    >
      <Command>
        <CommandInput placeholder="Search by ticker or company" />
        <CommandList>
          <CommandEmpty>
            {failed
              ? "The token list did not arrive. Close this and open it again."
              : tokens
                ? "No Tokenized Stock matches that."
                : "Reading the list…"}
          </CommandEmpty>
          {tokens && (
            <CommandGroup heading={`${tokens.length} Tokenized Stocks`}>
              {tokens.map((token) => (
                <CommandItem
                  key={token.symbol}
                  value={`${token.symbol} ${token.name}`}
                  onSelect={() => {
                    onOpenChange(false);
                    onPick(token.symbol);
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
