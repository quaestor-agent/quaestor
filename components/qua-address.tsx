"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** The contract address of $QUA on Base, to copy or to open on Basescan. */
export function QuaAddress({ address, className }: { address: string; className?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(address);
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };
  return (
    <div className={cn("flex flex-wrap items-center gap-x-3 gap-y-2", className)}>
      <code className="font-mono text-sm break-all">{address}</code>
      <Button type="button" variant="outline" size="sm" onClick={copy} aria-label="Copy the contract address">
        {copied ? <Check aria-hidden /> : <Copy aria-hidden />}
        {copied ? "Copied" : "Copy"}
      </Button>
      <a
        href={`https://basescan.org/token/${address}`}
        target="_blank"
        rel="noreferrer"
        className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
      >
        Basescan
      </a>
    </div>
  );
}
