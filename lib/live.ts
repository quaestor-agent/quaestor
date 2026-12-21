"use client";

import { useEffect, useState } from "react";

import { get } from "./get";
import type { ChainSnapshot, CorporateAction, StockToken } from "./types";

export type Live = {
  tokens: StockToken[] | null;
  chain: ChainSnapshot | null;
  actions: CorporateAction[] | null;
};

const NONE: Live = { tokens: null, chain: null, actions: null };
const AGAIN_AFTER = 30_000;
let kept: { at: number; live: Promise<Live> } | null = null;

/** One request for all parts of a page, and for the next page if it comes within half a minute. */
function readLive(): Promise<Live> {
  if (!kept || Date.now() - kept.at > AGAIN_AFTER) {
    const live = get<Live>("/api/live");
    const mine = { at: Date.now(), live };
    kept = mine;
    live.catch(() => {
      if (kept === mine) kept = null;
    });
  }
  return kept.live;
}

/**
 * The live figures. Null until they arrive. The pages are plain files, so they open even when the figures
 * cannot be read: every part is then null and says "not read".
 */
export function useLive(): Live | null {
  const [live, setLive] = useState<Live | null>(null);
  useEffect(() => {
    let shown = true;
    readLive()
      .catch(() => NONE)
      .then((next) => {
        if (shown) setLive(next);
      });
    return () => {
      shown = false;
    };
  }, []);
  return live;
}
