"use client";

import { ArrowDown, ArrowUp, ChevronDown, ExternalLink, Search } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { AskButton } from "@/components/ask/ask-button";
import { DayMove } from "@/components/day-move";
import { FeedChart } from "@/components/feed-chart";
import { PoolPrice } from "@/components/pool-price";
import { TokenLogo } from "@/components/token-logo";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { explorerToken } from "@/lib/chain";
import { get } from "@/lib/get";
import { age, day, numCompact, shortAddress, signedPct, usd, usdCompact } from "@/lib/format";
import { useLive } from "@/lib/live";
import { SECTORS, sectorOf, type Sector } from "@/lib/sectors";
import type { FeedPoint, StockToken, TokenDetail } from "@/lib/types";
import { cn } from "@/lib/utils";

/** How far the DEX pool price sits above (+) or below (−) one share times the multiplier. */
function dexPremium(t: StockToken) {
  return t.pool && t.tokenPrice ? t.pool.price / t.tokenPrice - 1 : null;
}

const noPool = (t: StockToken) => (t.hasPool === null ? "not read" : "no pool");

/** `roomy` columns show only while the list is sorted by them; the panel beside the list has their figures. */
type Spec = { label: string; value: (t: StockToken) => number | null; show: (t: StockToken) => string; roomy?: true };
const columns = {
  supplyValueUsd: {
    label: "Value onchain",
    value: (t) => t.supplyValueUsd,
    show: (t) => usdCompact(t.supplyValueUsd),
    roomy: true,
  },
  tradedUsd: { label: "Traded onchain", value: (t) => t.tradedUsd, show: (t) => usdCompact(t.tradedUsd) },
  change24h: {
    label: "24h move",
    value: (t) => t.change24h,
    show: (t) => signedPct(t.change24h === null ? null : t.change24h / 100),
  },
  premium: {
    label: "DEX premium",
    value: dexPremium,
    show: (t) => (t.pool ? signedPct(dexPremium(t)) : noPool(t)),
  },
  multiplier: { label: "Shares per token", value: (t) => t.multiplier, show: (t) => t.multiplier.toFixed(4), roomy: true },
} satisfies Record<string, Spec>;
type Column = keyof typeof columns;
const roomy = (key: Column) => ("roomy" in columns[key] ? "md:hidden" : "");
const keys = Object.keys(columns) as Column[];

/** The list, opened at the token named in the address. */
export function TokenDesk() {
  const live = useLive();
  if (!live) return <Skeleton className="mt-10 h-[36rem] w-full" />;
  if (!live.tokens?.length) {
    return (
      <p className="mt-10 border-y py-10 text-muted-foreground">Tokenized Stock prices did not arrive. Reload to try again.</p>
    );
  }
  const asked = new URLSearchParams(window.location.search).get("t")?.toUpperCase();
  const initial =
    live.tokens.find((token) => token.symbol.toUpperCase() === asked || token.ticker === asked) ?? live.tokens[0];
  return <Desk key={initial.symbol} tokens={live.tokens} initial={initial.symbol} />;
}

function Desk({ tokens, initial }: { tokens: StockToken[]; initial: string }) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<Column>("tradedUsd");
  const [up, setUp] = useState(false);
  const [onchainOnly, setOnchainOnly] = useState(false);
  const [sector, setSector] = useState<Sector | "all">("all");
  const [symbol, setSymbol] = useState(initial);
  const detail = useRef<HTMLDivElement>(null);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return tokens
      .filter((t) => !onchainOnly || t.hasFeed || t.pool)
      .filter((t) => sector === "all" || sectorOf(t.symbol) === sector)
      .filter((t) => !q || t.symbol.toLowerCase().includes(q) || t.name.toLowerCase().includes(q) || t.exchange?.toLowerCase().startsWith(q))
      .sort((a, b) => {
        // A token with no figure for the column goes to the end either way.
        const x = columns[sort].value(a);
        const y = columns[sort].value(b);
        if (x === null || y === null) return x === y ? 0 : x === null ? 1 : -1;
        return (y - x) * (up ? -1 : 1);
      });
  }, [tokens, query, sort, up, onchainOnly, sector]);

  const counts = useMemo(() => {
    const count = new Map<Sector, number>();
    for (const t of tokens) count.set(sectorOf(t.symbol), (count.get(sectorOf(t.symbol)) ?? 0) + 1);
    return count;
  }, [tokens]);

  const token = tokens.find((t) => t.symbol === symbol) ?? tokens[0];

  const choose = (next: string) => {
    setSymbol(next);
    window.history.replaceState(null, "", `/tokens?t=${next}`);
    // Side by side on a wide screen; on a narrow one the panel is above the table.
    if (window.innerWidth < 1024) detail.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };
  const sortBy = (next: Column) => {
    setUp(next === sort ? !up : false);
    setSort(next);
  };

  return (
    <div className="mt-10 grid grid-cols-1 border lg:grid-cols-[24rem_minmax(0,1fr)]">
      <div ref={detail} className="scroll-mt-16 border-b lg:border-r lg:border-b-0">
        <Detail key={token.symbol} token={token} />
      </div>

      <section aria-label="All Tokenized Stocks" className="min-w-0">
        <div className="flex flex-wrap items-center gap-2 border-b p-4">
          <div className="relative min-w-48 flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              id="token-search"
              type="search"
              aria-label="Search Tokenized Stocks"
              placeholder={`Search ${tokens.length} tokens`}
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              className="h-11 pl-9 text-base"
            />
          </div>
          <Button
            variant={onchainOnly ? "default" : "outline"}
            className="h-11 px-4"
            aria-pressed={onchainOnly}
            onClick={() => setOnchainOnly(!onchainOnly)}
          >
            Has onchain price
          </Button>
          <Picker
            id="token-sector"
            label="Sector"
            value={sector}
            onChange={setSector}
            options={[
              { value: "all", label: "All sectors", count: tokens.length },
              ...SECTORS.filter((name) => counts.get(name)).map((name) => ({ value: name, label: name, count: counts.get(name) })),
            ]}
            className="min-w-40 flex-1 md:flex-none"
          />
          <Picker
            id="token-sort"
            label="Sort by"
            lead="Sort by"
            value={sort}
            onChange={sortBy}
            options={keys.map((key) => ({ value: key, label: columns[key].label }))}
            className="min-w-40 flex-1 md:flex-none"
          />
        </div>

        {/* The raised column is the one the list is sorted by. */}
        <table className="ledger">
          <thead className="sticky top-16 z-10 bg-background">
            <tr className="[&>th]:border-b">
              <th className="pt-5 pl-4">Token</th>
              <th className="num pt-5 whitespace-nowrap">Price</th>
              {keys.map((key) => (
                <th
                  key={key}
                  aria-sort={sort === key ? (up ? "ascending" : "descending") : undefined}
                  className={cn("num pt-5 pr-4 pl-3 whitespace-nowrap", key === sort ? "hl" : cn("hidden md:table-cell", roomy(key)))}
                >
                  <button
                    type="button"
                    onClick={() => sortBy(key)}
                    className="inline-flex items-center justify-end gap-1 text-right whitespace-nowrap hover:text-foreground"
                  >
                    {key === sort && (up ? <ArrowUp className="size-3.5 shrink-0" /> : <ArrowDown className="size-3.5 shrink-0" />)}
                    {columns[key].label}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="[&>tr:first-child>*]:border-t-0">
            {rows.map((t) => {
              const chosen = t.symbol === token.symbol;
              return (
                <tr key={t.symbol} onClick={() => choose(t.symbol)} className="group cursor-pointer transition-colors hover:bg-muted">
                  <th
                    scope="row"
                    className={cn("w-full max-w-0 border-l-2 border-l-transparent pr-3 pl-3.5", chosen && "border-l-foreground bg-muted")}
                  >
                    <button type="button" aria-pressed={chosen} className="flex w-full items-center gap-3 text-left">
                      <TokenLogo
                        symbol={t.symbol}
                        className={cn("transition-colors group-hover:bg-foreground group-hover:text-background", chosen && "bg-foreground text-background")}
                      />
                      <span className="min-w-0">
                        <span className="block truncate">
                          {t.symbol}
                          <Exchange token={t} />
                        </span>
                        <span className="block truncate text-sm font-normal text-muted-foreground">{t.name}</span>
                      </span>
                    </button>
                  </th>
                  <td className={cn("num", chosen && "bg-muted")}>{usd(t.tokenPrice)}</td>
                  {keys.map((key) => (
                    <td
                      key={key}
                      className={cn(
                        "num pr-4 pl-3",
                        key === sort ? "hl" : cn("hidden text-muted-foreground md:table-cell", roomy(key)),
                        key !== sort && chosen && "bg-muted",
                      )}
                    >
                      {columns[key].show(t)}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
        {rows.length === 0 && (
          <div className="px-4 py-12 text-center text-muted-foreground">
            <p>No Tokenized Stock matches that.</p>
            <Button
              variant="outline"
              className="mt-4 h-11 px-4"
              onClick={() => {
                setQuery("");
                setOnchainOnly(false);
                setSector("all");
              }}
            >
              Show all {tokens.length}
            </Button>
          </div>
        )}
      </section>
    </div>
  );
}

/** The chosen token: what it is and costs, its feed's history, and the other figures. Stays in view beside the table. */
function Detail({ token }: { token: StockToken }) {
  const [detail, setDetail] = useState<TokenDetail | "loading" | "failed">("loading");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    get<TokenDetail>(`/api/tokens/${token.symbol}`, controller.signal)
      .then(setDetail)
      .catch(() => {
        if (!controller.signal.aborted) setDetail("failed");
      });
    return () => controller.abort();
  }, [token.symbol, attempt]);

  const loaded = typeof detail === "object" ? detail : null;
  const next = loaded?.actions.find((action) => action.status !== "completed");
  return (
    <section aria-label={token.symbol} className="lg:sticky lg:top-16 lg:max-h-[calc(100dvh-4rem)] lg:overflow-y-auto">
      <div className="p-5 sm:p-6">
        <div className="flex items-center gap-3.5">
          <TokenLogo symbol={token.symbol} className="size-12 bg-foreground text-lg text-background" />
          <div className="min-w-0">
            <h2 className="text-xl leading-tight font-medium tracking-tight">
              {token.symbol}
              <Exchange token={token} />
            </h2>
            <p className="truncate text-muted-foreground">{token.name}</p>
          </div>
        </div>
        <p className="mt-5 font-heading text-5xl leading-none whitespace-nowrap">
          {usd(token.tokenPrice)}
        </p>
        <p className="mt-2.5 text-sm text-muted-foreground">
          for one token, which stands for {token.multiplier.toFixed(4)} shares
        </p>
        {token.paused && <p className="mt-3 text-sm">Its issuer has paused transfers of this token.</p>}
        <div className="mt-5">
          <DayMove token={token} />
        </div>
        <AskButton symbol={token.symbol} className="mt-5 h-12 w-full text-base">
          Ask about {token.symbol}
        </AskButton>
      </div>
      <div className="border-t p-5 sm:p-6">
        {!token.hasFeed ? (
          <ShareHistory symbol={token.symbol} />
        ) : detail === "loading" ? (
          <Skeleton className="h-44 w-full" />
        ) : detail === "failed" ? (
          <div className="flex h-44 flex-col items-center justify-center gap-4 text-center text-muted-foreground">
            The onchain figures did not arrive.
            <Button
              variant="outline"
              className="h-10 px-4"
              onClick={() => {
                setDetail("loading");
                setAttempt(attempt + 1);
              }}
            >
              Read again
            </Button>
          </div>
        ) : detail.feed && detail.history.length > 1 ? (
          <FeedChart points={detail.history} />
        ) : (
          <p className="ruled flex h-44 items-center justify-center px-5 text-center text-sm">
            <span className="bg-background px-4 py-3">
              The price feed did not answer just now.
            </span>
          </p>
        )}
      </div>
      <dl className="grid grid-cols-2 border-t text-sm [&>div]:border-b [&>div]:px-5 [&>div]:py-3.5 sm:[&>div]:px-6 [&>div:nth-child(odd)]:border-r [&>div:nth-last-child(-n+2)]:border-b-0">
        <Fact label="Onchain price">
          {loaded?.feed ? (
            <>
              {usd(loaded.feed.price)}
              <span className="block text-xs text-muted-foreground">{age(loaded.feed.ageMinutes)}</span>
            </>
          ) : token.hasFeed && detail === "loading" ? (
            "reading…"
          ) : (
            <PoolPrice token={token} />
          )}
        </Fact>
        <Fact label="DEX pool">
          {token.pool ? (
            <>
              {usdCompact(token.pool.sizeUsd)}
              <span className="block text-xs text-muted-foreground">
                {token.pool.volume24hUsd > 0 ? `${usdCompact(token.pool.volume24hUsd)} traded in 24h` : "no trades in 24h"}
              </span>
            </>
          ) : token.hasPool === null ? (
            "not read"
          ) : (
            "none active"
          )}
        </Fact>
        <Fact label="DEX premium">
          {token.pool ? (
            <>
              {signedPct(dexPremium(token))}
              <span className="block text-xs text-muted-foreground">pool price vs token price</span>
            </>
          ) : (
            noPool(token)
          )}
        </Fact>
        <Fact label="One share">
          {usd(token.sharePrice)}
          {token.exchange && <span className="block text-xs text-muted-foreground">listed on {token.exchange}</span>}
        </Fact>
        <Fact label="Traded onchain">
          {usdCompact(token.tradedUsd)}
          <span className="block text-xs text-muted-foreground">in every DEX pool, 24h</span>
        </Fact>
        <Fact label="Tokens onchain">
          {numCompact(token.supply)}
          <span className="block text-xs text-muted-foreground">worth {usdCompact(token.supplyValueUsd)}</span>
        </Fact>
        <Fact label="Next dividend or split">
          {next ? (
            <>
              {next.processDate ? day(next.processDate) : "no date yet"}
              <span className="block text-xs text-muted-foreground">{next.detail}</span>
            </>
          ) : detail === "loading" ? (
            "reading…"
          ) : loaded ? (
            "none listed"
          ) : (
            "not read"
          )}
        </Fact>
        <Fact label="Shares per token">{token.multiplier.toFixed(4)}</Fact>
        <Fact label="Sector">{sectorOf(token.symbol)}</Fact>
        <Fact label="Contract">
          <a
            href={explorerToken(token.address)}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 underline underline-offset-2"
          >
            {shortAddress(token.address)} <ExternalLink className="size-3.5" />
          </a>
        </Fact>
      </dl>
    </section>
  );
}

/** A menu in the site's own style, where a native list would open in the system's. */
function Picker<T extends string>({
  id,
  label,
  lead,
  value,
  options,
  onChange,
  className,
}: {
  id: string;
  label: string;
  lead?: string;
  value: T;
  options: { value: T; label: string; count?: number }[];
  onChange: (value: T) => void;
  className?: string;
}) {
  const current = options.find((option) => option.value === value);
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          id={id}
          variant="outline"
          aria-label={`${label}: ${current?.label}`}
          className={cn("h-11 justify-between gap-3 px-4 font-normal", className)}
        >
          <span className="truncate">
            {lead && <span className="text-muted-foreground">{lead} </span>}
            {current?.label}
          </span>
          <ChevronDown className="text-muted-foreground" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        align="start"
        className="max-h-[min(24rem,var(--radix-dropdown-menu-content-available-height))] w-auto min-w-(--radix-dropdown-menu-trigger-width) rounded-none border p-1 shadow-lg ring-0 [scrollbar-color:var(--border)_transparent] [scrollbar-width:thin]"
      >
        <DropdownMenuRadioGroup value={value} onValueChange={(next) => onChange(next as T)}>
          {options.map((option) => (
            <DropdownMenuRadioItem key={option.value} value={option.value} className="h-10 gap-6 rounded-none pr-9 pl-3 text-sm">
              {option.label}
              {option.count !== undefined && (
                <span className="ml-auto font-mono text-xs text-muted-foreground tabular-nums">{option.count}</span>
              )}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** The share's last three days, for a token that has no feed to chart. */
function ShareHistory({ symbol }: { symbol: string }) {
  const [points, setPoints] = useState<FeedPoint[] | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    get<{ points: FeedPoint[] }>(`/api/tokens/${symbol}/history`, controller.signal)
      .then((body) => setPoints(body.points))
      .catch(() => {
        if (!controller.signal.aborted) setPoints([]);
      });
    return () => controller.abort();
  }, [symbol]);

  if (!points) return <Skeleton className="h-44 w-full" />;
  if (points.length > 1) return <FeedChart points={points} of="share" />;
  return (
    <p className="ruled flex h-44 items-center justify-center px-5 text-center text-sm">
      <span className="bg-background px-4 py-3">The price history did not answer just now.</span>
    </p>
  );
}

/** Where the share behind the token is listed, after its ticker. */
function Exchange({ token }: { token: StockToken }) {
  return (
    token.exchange && (
      <span title={`The share is listed on ${token.exchange}`} className="text-sm font-normal tracking-normal text-muted-foreground">
        {" "}
        · {token.exchange}
      </span>
    )
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-mono text-[0.8125rem] leading-snug">{children}</dd>
    </div>
  );
}
