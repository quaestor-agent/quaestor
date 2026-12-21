import Link from "next/link";

import { PoolPrice } from "@/components/pool-price";
import { age, num, numCompact, signedPct, usd, usdCompact, etTime } from "@/lib/format";
import { FREE } from "@/lib/qua";
import type { Reading } from "@/lib/types";

/** The exact figures handed to the agent, so the answer can be checked line by line. */
export function ReadingCard({ reading }: { reading: Reading }) {
  const { tokens, chain, overview, missing, holdings, holdingsValueUsd, rankings } = reading;
  const many = tokens.length > FREE.tokens;
  return (
    <details className="group border text-sm" open={!overview && !many}>
      <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-3 [&::-webkit-details-marker]:hidden">
        <span>
          {overview
            ? `Read the ${tokens.length} most traded Tokenized Stocks`
            : many
              ? `Read ${tokens.length} Tokenized Stocks`
              : `Read ${tokens.map((t) => t.symbol).join(", ")}`}
          <span className="text-muted-foreground"> at {etTime(reading.readAt)}</span>
        </span>
        <span className="shrink-0 text-muted-foreground group-open:hidden">Show figures</span>
        <span className="hidden shrink-0 text-muted-foreground group-open:inline">Hide</span>
      </summary>
      <div className="space-y-4 border-t px-4 py-4">
        {tokens.length > 0 && (
          <div className="overflow-x-auto">
            <table className="ledger min-w-[28rem] [&_td]:py-2.5 [&_tbody_th]:py-2.5 [&_tr>*]:pr-4">
              <thead>
                <tr>
                  <th>Token</th>
                  <th className="num hl pt-3 pl-4">Token price</th>
                  <th className="num pl-4">Onchain price</th>
                  <th className="num">24h</th>
                  <th className="num">Shares per token</th>
                </tr>
              </thead>
              <tbody>
                {tokens.map((token) => (
                  <tr key={token.symbol}>
                    <th scope="row">{token.symbol}</th>
                    <td className="num hl pl-4 text-[0.8125rem]">{usd(token.tokenPrice)}</td>
                    <td className="num pl-4 text-[0.8125rem]">
                      {token.feed ? (
                        <>
                          {usd(token.feed.price)}
                          <span className="block text-xs text-muted-foreground">{age(token.feed.ageMinutes)}</span>
                        </>
                      ) : (
                        <PoolPrice token={token} />
                      )}
                    </td>
                    <td className="num text-[0.8125rem]">{signedPct(token.change24h === null ? null : token.change24h / 100)}</td>
                    <td className="num text-[0.8125rem]">{token.multiplier.toFixed(4)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <dl className="grid grid-cols-2 gap-x-6 gap-y-3 sm:grid-cols-4">
          <Fact label="Block" value={num(chain.block)} />
          <Fact label="Gas" value={chain.gasGwei === null ? "not read" : `${numCompact(chain.gasGwei)} gwei`} />
          <Fact label="DEX volume, 24h" value={usdCompact(chain.dexVolume24hUsd)} />
          <Fact label="Value locked" value={usdCompact(chain.tvlUsd)} />
        </dl>
        {rankings && (
          <p className="text-muted-foreground tabular-nums">
            Biggest 24-hour moves of all {rankings.of}:{" "}
            {rankings.biggestMoves
              .slice(0, 5)
              .map((r) => `${r.symbol} ${signedPct(r.value / 100)}`)
              .join(", ")}
          </p>
        )}
        {holdings && (
          <p className="text-muted-foreground">
            {holdings.length
              ? `Your wallet: ${holdings.map((h) => `${numCompact(h.balance)} ${h.symbol}`).join(", ")}. Worth ${usd(holdingsValueUsd)} together.`
              : "Your wallet holds no Tokenized Stocks."}
          </p>
        )}
        {missing.length > 0 && <p>Not read this time: {missing.join(", ")}.</p>}
        <p className="text-muted-foreground">
          <Link href="/docs/data-sources" className="underline underline-offset-2 hover:text-foreground">
            Where these figures come from
          </Link>
        </p>
      </div>
    </details>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 font-mono text-[0.8125rem]">{value}</dd>
    </div>
  );
}
