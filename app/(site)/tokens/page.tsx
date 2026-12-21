import type { Metadata } from "next";

import { TokenDesk } from "@/components/token-desk";

export const metadata: Metadata = { title: "Tokenized Stocks" };

export default function TokensPage() {
  return (
    <div className="mx-auto max-w-[76rem] px-4 pt-14 pb-20 sm:px-6">
      <h1 className="font-heading text-[clamp(2.5rem,4.4vw,3.5rem)] leading-[1.1]">Tokenized Stocks</h1>
      <p className="mt-4 max-w-[34rem] text-lg leading-snug text-muted-foreground">
        Everything the agent can read about Coinbase’s Tokenized Stocks on Base. Choose one to see its price history and ask about
        it.
      </p>
      <TokenDesk />
    </div>
  );
}
