"use client";

import Link from "next/link";

import { DayMove } from "@/components/day-move";
import { CountUp } from "@/components/effects/count-up";
import { Mark } from "@/components/mark";
import { TokenLogo } from "@/components/token-logo";
import { Skeleton } from "@/components/ui/skeleton";
import { day, NOT_READ, num, usd, usdCompact, etTime } from "@/lib/format";
import { CELL } from "@/lib/logo-sheet";
import { LOGOS } from "@/lib/logos";
import { useLive } from "@/lib/live";
import { treemap } from "@/lib/treemap";
import type { StockToken } from "@/lib/types";
import { cn } from "@/lib/utils";

/** The total on the left, and which tokens it is made of on the right. */
export function ValueMap() {
  const live = useLive();
  if (!live) return <Skeleton className="mt-12 h-[26rem] w-full" />;
  const { chain, tokens } = live;
  const valued = (tokens ?? [])
    .filter((token) => token.supplyValueUsd)
    .sort((a, b) => b.supplyValueUsd! - a.supplyValueUsd!);
  const total = valued.reduce((sum, token) => sum + token.supplyValueUsd!, 0);
  return (
    <div className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-[1fr_2fr] lg:gap-14">
      <div className="flex flex-col">
        <p className="text-muted-foreground">All Tokenized Stocks onchain are worth</p>
        <p className="mt-3 font-heading text-[clamp(2.75rem,4.6vw,4rem)] leading-none whitespace-nowrap">
          {total ? (
            <>
              $<CountUp value={total} format="numCompact" />
            </>
          ) : (
            NOT_READ
          )}
        </p>
        <dl className="mt-9 [&>div]:flex [&>div]:items-baseline [&>div]:justify-between [&>div]:gap-4 [&>div]:border-t [&>div]:py-3.5">
          <div>
            <dt className="text-muted-foreground">Traded on DEXs, 24 hours</dt>
            <dd className="font-mono text-sm">{usdCompact(chain?.dexVolume24hUsd ?? null)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Locked in apps</dt>
            <dd className="font-mono text-sm">{usdCompact(chain?.tvlUsd ?? null)}</dd>
          </div>
          <div>
            <dt className="text-muted-foreground">Latest block</dt>
            <dd className="font-mono text-sm">{num(chain?.block ?? null)}</dd>
          </div>
        </dl>
        <p className="mt-auto border-t pt-4 text-sm text-muted-foreground">
          {chain ? `Read at ${etTime(chain.readAt)}.` : "Not read just now."}
        </p>
      </div>
      {total > 0 ? (
        <>
          <Cells tokens={valued} total={total} most={13} aspect={1.85} narrowest={9} className="hidden aspect-[1.85] sm:block" />
          <Cells tokens={valued} total={total} most={6} aspect={0.86} narrowest={22} className="aspect-[0.86] sm:hidden" />
        </>
      ) : (
        <NotRead what="Tokenized Stock values" />
      )}
    </div>
  );
}

/** Cells lower than this share of the map, in percent, have no room for two lines. */
const FLAT = 15;
const drawn = (symbol: string) => symbol in LOGOS || CELL.has(symbol);

/** One cell per token and one for the rest. Names fewer tokens if that avoids a cell too small for its logo. */
function divide(tokens: StockToken[], total: number, most: number, aspect: number, narrowest: number) {
  const tries = Array.from({ length: Math.max(1, most - 2) }, (_, less) => {
    const named = tokens.slice(0, most - less);
    const rest = total - named.reduce((sum, token) => sum + token.supplyValueUsd!, 0);
    const cells = treemap([...named.map((token) => token.supplyValueUsd!), rest], aspect);
    // 1 or more: every named cell is large enough.
    const room = Math.min(...named.map((_, i) => Math.min(cells[i].h / FLAT, cells[i].w / narrowest)));
    return { named, rest, cells, room };
  });
  return tries.find((one) => one.room >= 1) ?? tries.reduce((best, one) => (one.room > best.room ? one : best));
}

function Cells({
  tokens,
  total,
  most,
  aspect,
  narrowest,
  className,
}: {
  tokens: StockToken[];
  total: number;
  most: number;
  aspect: number;
  /** In percent of the width. */
  narrowest: number;
  className: string;
}) {
  const { named, rest, cells } = divide(tokens, total, most, aspect, narrowest);
  const largest = named[0].supplyValueUsd!;
  const others = tokens
    .slice(named.length)
    .filter((token) => token.symbol in LOGOS)
    .slice(0, 12);
  const place = (i: number) => ({
    left: `${cells[i].x}%`,
    top: `${cells[i].y}%`,
    width: `${cells[i].w}%`,
    height: `${cells[i].h}%`,
  });
  return (
    <div className={cn("relative -m-[3px]", className)}>
      {named.map((token, i) => {
        const share = token.supplyValueUsd! / total;
        const flat = cells[i].h < FLAT;
        return (
          <Link
            key={token.symbol}
            href={`/tokens?t=${token.symbol}`}
            title={`${token.name}: ${usdCompact(token.supplyValueUsd)}`}
            className="group absolute p-[3px]"
            style={place(i)}
          >
            <span
              className={cn(
                "relative flex size-full justify-between gap-1 overflow-hidden px-3 transition-colors duration-300 group-hover:bg-foreground! group-hover:text-background",
                flat ? "items-center" : "flex-col py-3",
                i === 0 && "bg-foreground text-background",
              )}
              style={i ? { background: `oklch(${(0.2 + 0.2 * Math.sqrt(token.supplyValueUsd! / largest)).toFixed(3)} 0 0)` } : undefined}
            >
              <span className={cn("leading-none font-medium tracking-tight", share > 0.08 ? "text-lg sm:text-2xl" : share > 0.035 ? "text-base" : "text-sm")}>
                {token.symbol}
              </span>
              <span className={cn("font-mono leading-none", share > 0.035 ? "text-xs sm:text-sm" : "text-xs")}>
                {(share * 100).toFixed(1)}%
              </span>
              {!flat && drawn(token.symbol) && (
                <TokenLogo
                  symbol={token.symbol}
                  className={cn(
                    "absolute bg-transparent",
                    share > 0.08
                      ? "right-1 bottom-2 size-8 sm:right-3 sm:bottom-3 sm:size-14"
                      : share > 0.035
                        ? "right-1 bottom-1 size-8 sm:right-2 sm:bottom-1.5 sm:size-11"
                        : cells[i].w < 14
                          ? "right-1 bottom-1.5 size-7"
                          : "right-1 bottom-1 size-7 sm:right-1.5 sm:size-9",
                  )}
                />
              )}
            </span>
          </Link>
        );
      })}
      <Link href="/tokens" className="group absolute p-[3px]" style={place(named.length)}>
        <span className="flex size-full flex-col justify-between border p-3 transition-colors duration-300 group-hover:border-foreground">
          <span className="text-sm leading-none font-medium sm:text-base">{tokens.length - named.length} others</span>
          {/* A few of them, dim, each lighting up now and then. */}
          <span aria-hidden className="grid grid-cols-4 place-items-center gap-y-2 sm:gap-y-4">
            {others.map((token, i) => (
              <span
                key={token.symbol}
                className="iso-pulse-soft"
                style={{ animationDuration: "6s", animationDelay: `${-((i * 5) % 12) * 0.5}s` }}
              >
                <TokenLogo symbol={token.symbol} className="size-10 bg-transparent sm:size-14" />
              </span>
            ))}
          </span>
          <span className="font-mono text-xs leading-none sm:text-sm">{((rest / total) * 100).toFixed(1)}%</span>
        </span>
      </Link>
    </div>
  );
}

/** The most traded tokens, with the price of one token as the raised column. */
export function BusiestTokens() {
  const live = useLive();
  if (!live) return <Skeleton className="h-[30rem] w-full" />;
  const { tokens } = live;
  if (!tokens) return <NotRead what="Tokenized Stock prices" />;
  return (
    <table className="ledger">
      <thead>
        <tr>
          <th>
            <span className="sr-only">Token</span>
          </th>
          <th className="num whitespace-nowrap max-sm:hidden">One share</th>
          <th className="num w-28 max-sm:hidden">Shares per token</th>
          <th className="num whitespace-nowrap max-md:hidden">Traded onchain</th>
          <th className="max-lg:hidden lg:pl-8">Last 24 hours</th>
          <th className="num hl whitespace-nowrap">
            <Mark className="mb-3 ml-auto size-5" />
            One token
          </th>
        </tr>
      </thead>
      <tbody>
        {tokens.slice(0, 7).map((token) => (
          <tr key={token.symbol} className="group">
            <th scope="row" className="w-full max-w-0 lg:w-[30%]">
              <Link href={`/tokens?t=${token.symbol}`} className="flex items-center gap-3.5">
                <TokenLogo symbol={token.symbol} className="transition-colors group-hover:bg-foreground group-hover:text-background" />
                <span className="min-w-0">
                  <span className="block">{token.symbol}</span>
                  <span className="block truncate text-sm font-normal text-muted-foreground">{token.name}</span>
                </span>
              </Link>
            </th>
            <td className="num text-muted-foreground max-sm:hidden">{usd(token.sharePrice)}</td>
            <td className="num text-muted-foreground max-sm:hidden">{token.multiplier.toFixed(4)}</td>
            <td className="num text-muted-foreground max-md:hidden">{usdCompact(token.tradedUsd)}</td>
            <td className="w-[24%] max-lg:hidden lg:pl-8">
              <DayMove token={token} />
            </td>
            <td className="num hl">{usd(token.tokenPrice)}</td>
          </tr>
        ))}
      </tbody>
      <tfoot aria-hidden>
        <tr>
          <td />
          <td className="max-sm:hidden" />
          <td className="max-sm:hidden" />
          <td className="max-md:hidden" />
          <td className="max-lg:hidden" />
          <td className="hl" />
        </tr>
      </tfoot>
    </table>
  );
}

/** What is about to change a multiplier, in order of date. */
export function NextActions() {
  const live = useLive();
  if (!live) return <Skeleton className="h-96 w-full" />;
  const { actions } = live;
  if (!actions) return <NotRead what="The dividend list" />;
  if (!actions.length) return <p className="border-y py-6 text-muted-foreground">Nothing is scheduled right now.</p>;
  return (
    <table className="ledger">
      <thead>
        <tr>
          <th>
            <span className="sr-only">Token</span>
          </th>
          <th className="max-sm:hidden">What</th>
          <th className="num">Date</th>
          <th className="num hl">Amount</th>
        </tr>
      </thead>
      <tbody>
        {actions.slice(0, 8).map((action) => (
          <tr key={action.symbol + action.kind + action.processDate} className="group">
            <th scope="row">
              <Link href={`/tokens?t=${action.symbol}`} className="flex items-center gap-3.5">
                <TokenLogo symbol={action.symbol} className="transition-colors group-hover:bg-foreground group-hover:text-background" />
                {action.symbol}
              </Link>
            </th>
            <td className="text-muted-foreground max-sm:hidden">{action.kind}</td>
            <td className="num text-muted-foreground">
              {action.processDate ? day(action.processDate).replace(/, \d+$/, "") : "no date yet"}
            </td>
            <td className="num hl max-sm:whitespace-normal">{action.detail}</td>
          </tr>
        ))}
      </tbody>
      <tfoot aria-hidden>
        <tr>
          <td />
          <td className="max-sm:hidden" />
          <td />
          <td className="hl" />
        </tr>
      </tfoot>
    </table>
  );
}

function NotRead({ what }: { what: string }) {
  return <p className="border-y py-6 text-muted-foreground">{what} did not arrive. Reload to try again.</p>;
}
