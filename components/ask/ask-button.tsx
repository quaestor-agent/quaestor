"use client";

import { useAsk } from "@/components/ask/ask-provider";
import { Button } from "@/components/ui/button";

/** Opens the agent, with a token already added when one is given. */
export function AskButton({ symbol, ...props }: React.ComponentProps<typeof Button> & { symbol?: string }) {
  const { setOpen, attach } = useAsk();
  return (
    <Button
      {...props}
      onClick={() => {
        if (symbol) attach(symbol);
        setOpen(true);
      }}
    />
  );
}
