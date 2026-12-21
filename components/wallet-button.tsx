"use client";

import { Bell, ChevronDown, LogOut, PenLine } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useWallet } from "@/components/wallet-provider";
import { num, shortAddress, usd } from "@/lib/format";
import { qua } from "@/lib/qua";
import { site } from "@/lib/site";
import type { Holding } from "@/lib/types";

export function WalletButton({
  className,
  label = "Connect",
  variant = "outline",
}: {
  className?: string;
  label?: string;
  variant?: "outline" | "default";
}) {
  const { address, connecting, connect, disconnect } = useWallet();
  if (!address) {
    return (
      <Button variant={variant} className={className} onClick={connect} disabled={connecting}>
        {connecting ? "Check your wallet" : label}
      </Button>
    );
  }
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" className={className}>
          <span className="font-mono text-sm">{shortAddress(address)}</span> <ChevronDown />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-72">
        {process.env.QUA_ON && (
          <>
            <Membership />
            <DropdownMenuSeparator />
          </>
        )}
        <DropdownMenuLabel>Your Tokenized Stocks</DropdownMenuLabel>
        <Holdings key={address} address={address} />
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={disconnect}>
          <LogOut /> Disconnect
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** What this wallet's $QUA opens up, or the way to show it belongs to the visitor. */
function Membership() {
  const { holder, limits, signing, signIn } = useWallet();
  const note = "px-1.5 pb-2 text-sm text-muted-foreground";
  return (
    <>
      <DropdownMenuLabel>Your {site.ticker}</DropdownMenuLabel>
      {holder === null ? (
        <>
          <p className={note}>Sign one message to show this wallet is yours. It costs nothing and moves nothing.</p>
          <DropdownMenuItem
            disabled={signing}
            onSelect={(event) => {
              event.preventDefault();
              void signIn();
            }}
          >
            <PenLine /> {signing ? "Check your wallet" : "Sign in"}
          </DropdownMenuItem>
        </>
      ) : holder === "reading" ? (
        <p className={note}>Reading your balance…</p>
      ) : holder === "failed" ? (
        <p className={note}>The balance did not arrive. Reload the page and connect again.</p>
      ) : (
        <p className={note}>
          You hold {num(Math.floor(holder.balance))}.{" "}
          {holder.level === null
            ? `${site.ticker} opens up more from ${num(qua.levels[0].hold)}.`
            : `${limits.questions} questions every ten minutes, up to ${limits.tokens} Tokenized Stocks in each.`}
        </p>
      )}
      {holder !== null && typeof holder === "object" && holder.level !== null && (
        <DropdownMenuItem asChild>
          <Link href="/alerts">
            <Bell /> Alerts and brief
          </Link>
        </DropdownMenuItem>
      )}
    </>
  );
}

function Holdings({ address }: { address: string }) {
  const [state, setState] = useState<Holding[] | "loading" | "failed">("loading");
  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/holdings", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ address }),
      signal: controller.signal,
    })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then(setState)
      .catch(() => !controller.signal.aborted && setState("failed"));
    return () => controller.abort();
  }, [address]);

  if (state === "loading") return <p className="px-1.5 py-2 text-sm text-muted-foreground">Reading balances…</p>;
  if (state === "failed")
    return <p className="px-1.5 py-2 text-sm text-muted-foreground">The balances did not arrive. Close this and open it again.</p>;
  if (!state.length)
    return <p className="px-1.5 py-2 text-sm text-muted-foreground">No Tokenized Stocks in this wallet on Base.</p>;
  return (
    <ul className="max-h-64 overflow-y-auto px-1.5 pb-1 text-sm">
      {state.map((holding) => (
        <li key={holding.symbol} className="flex justify-between gap-4 py-1.5">
          <span>
            {holding.symbol}{" "}
            <span className="text-muted-foreground">
              {holding.balance.toLocaleString("en-US", { maximumFractionDigits: 4 })}
            </span>
          </span>
          <span className="tabular-nums">{usd(holding.valueUsd)}</span>
        </li>
      ))}
    </ul>
  );
}
