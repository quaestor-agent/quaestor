"use client";

import { createContext, use, useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { baseChain } from "@/lib/chain";
import { FREE, type Holder, type Limits, type Pass, PASS_DAYS, qua } from "@/lib/qua";

type Provider = {
  request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  on?: (event: string, listener: (value: never) => void) => void;
  removeListener?: (event: string, listener: (value: never) => void) => void;
};

declare global {
  interface Window {
    ethereum?: Provider;
  }
}

type Wallet = {
  address: `0x${string}` | null;
  connecting: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
  /** Signed by this wallet, once its owner did. */
  pass: Pass | null;
  holder: Holder | "reading" | "failed" | null;
  signing: boolean;
  signIn: () => Promise<void>;
  limits: Limits;
};

const WalletContext = createContext<Wallet | null>(null);

export function useWallet() {
  const wallet = use(WalletContext);
  if (!wallet) throw new Error("useWallet needs WalletProvider");
  return wallet;
}

const CHAIN_ID = `0x${baseChain.id.toString(16)}`;

/** Where a pass waits in the browser, so its owner does not sign again on every visit. */
const KEPT = "quaestor pass";
type Kept = { account: string; until: number; pass: Pass };

/** Some wallets only show up after the page did, and say so with this. */
const ARRIVED = "ethereum#initialized";

function keptPass(account: string): Pass | null {
  try {
    const kept = JSON.parse(localStorage.getItem(KEPT) ?? "null") as Kept | null;
    return kept && kept.account === account.toLowerCase() && kept.until > Date.now() ? kept.pass : null;
  } catch {
    return null;
  }
}

function keep(kept: Kept | null) {
  try {
    if (kept) localStorage.setItem(KEPT, JSON.stringify(kept));
    else localStorage.removeItem(KEPT);
  } catch {
    // Storage is turned off: the pass lasts as long as the tab.
  }
}

/** Asks for the address and the network. With $QUA on, also for the sign-in message in lib/sign-in.ts. Nothing here can send. */
export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [address, setAddress] = useState<`0x${string}` | null>(null);
  const [connecting, setConnecting] = useState(false);
  const [signing, setSigning] = useState(false);
  const [signed, setSigned] = useState<{ pass: Pass; holder: Holder | "reading" | "failed" } | null>(null);

  const enter = useCallback(async (pass: Pass) => {
    setSigned({ pass, holder: "reading" });
    const response = await fetch("/api/pass", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(pass),
    }).catch(() => null);
    const holder = response?.ok ? ((await response.json().catch(() => "failed")) as Holder) : "failed";
    // Over, or no longer accepted: its owner can sign a new one.
    const over = response?.status === 401;
    if (over) keep(null);
    setSigned((now) => (now?.pass !== pass ? now : over ? null : { pass, holder }));
  }, []);

  const choose = useCallback(
    (account: `0x${string}` | null) => {
      setAddress(account);
      setSigned(null);
      if (process.env.QUA_ON && account) {
        const pass = keptPass(account);
        if (pass) void enter(pass);
      }
    },
    [enter],
  );

  const signIn = useCallback(async () => {
    if (process.env.QUA_ON && window.ethereum && address) {
      setSigning(true);
      try {
        const { signIn: sign } = await import("@/lib/sign-in");
        const pass = await sign(window.ethereum.request.bind(window.ethereum), address);
        keep({ account: address.toLowerCase(), until: Date.now() + PASS_DAYS * 24 * 3_600_000, pass });
        await enter(pass);
      } catch (error) {
        const declined = (error as { code?: number }).code === 4001;
        toast(declined ? "Nothing was signed" : "The wallet did not respond", {
          description: declined ? undefined : "Unlock it and try again.",
        });
      } finally {
        setSigning(false);
      }
    }
  }, [address, enter]);

  // Whoever signed in and did not disconnect is still connected after a reload. A wallet answers this
  // without opening a window, and only with accounts its owner already shared with the site.
  useEffect(() => {
    if (!process.env.QUA_ON) return;
    let over = false;
    const back = async () => {
      const accounts = await window.ethereum?.request({ method: "eth_accounts" }).catch(() => null);
      const account = (accounts as `0x${string}`[] | null | undefined)?.[0];
      if (!over && account && keptPass(account)) choose(account);
    };
    void back();
    window.addEventListener(ARRIVED, back, { once: true });
    return () => {
      over = true;
      window.removeEventListener(ARRIVED, back);
    };
  }, [choose]);

  useEffect(() => {
    const provider = window.ethereum;
    if (!address || !provider?.on) return;
    const changed = ((accounts: `0x${string}`[]) => choose(accounts[0] ?? null)) as (v: never) => void;
    provider.on("accountsChanged", changed);
    return () => provider.removeListener?.("accountsChanged", changed);
  }, [address, choose]);

  const connect = useCallback(async () => {
    const provider = window.ethereum;
    if (!provider) {
      toast("No wallet found in this browser", {
        description: "Install an EVM wallet extension, or open this page in your wallet's browser.",
      });
      return;
    }
    setConnecting(true);
    try {
      const [account] = (await provider.request({ method: "eth_requestAccounts" })) as `0x${string}`[];
      choose(account ?? null);
      try {
        await provider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: CHAIN_ID }] });
      } catch (error) {
        // 4902: the wallet does not know this network yet.
        if ((error as { code?: number }).code !== 4902) throw error;
        await provider.request({
          method: "wallet_addEthereumChain",
          params: [
            {
              chainId: CHAIN_ID,
              chainName: baseChain.name,
              nativeCurrency: baseChain.nativeCurrency,
              rpcUrls: baseChain.rpcUrls.default.http,
              blockExplorerUrls: [baseChain.blockExplorers.default.url],
            },
          ],
        });
      }
    } catch (error) {
      const declined = (error as { code?: number }).code === 4001;
      toast(declined ? "Wallet request declined" : "The wallet did not respond", {
        description: declined ? undefined : "Unlock it and try again.",
      });
    } finally {
      setConnecting(false);
    }
  }, [choose]);

  const value = useMemo((): Wallet => {
    const holder = signed?.holder ?? null;
    const level = holder && typeof holder === "object" ? holder.level : null;
    return {
      address,
      connecting,
      connect,
      disconnect: () => {
        keep(null);
        choose(null);
      },
      pass: signed?.pass ?? null,
      holder,
      signing,
      signIn,
      limits: level === null ? FREE : qua.levels[level],
    };
  }, [address, connecting, connect, choose, signed, signing, signIn]);
  return <WalletContext value={value}>{children}</WalletContext>;
}
