import type { Metadata } from "next";

import { DocPage, DocSection, docLink, Note } from "@/components/docs/doc-page";
import { freshness, site, sources } from "@/lib/site";

export const metadata: Metadata = { title: "Data sources" };

const list = [
  ["issuer", "The token list, multipliers, paused transfers, dividends and splits, and which tokens have a price feed."],
  ["prices", "The price of every token, how far it moved over 24 hours, and the three-day chart of tokens without a feed."],
  ["feeds", "The onchain price and its history, for tokens that have a feed."],
  ["pools", "The price, size and trading of each token’s largest DEX pool. This is the onchain price of a token without a feed. Pools under $1,000 are left out, and so are pools priced at under half or over twice the token price."],
  ["chain", "Latest block, gas, tokens in existence and wallet balances. If it is busy, a public node at publicnode.com answers instead, except for wallets."],
  ["activity", "DEX volume and value locked on Base."],
  ["explorer", "Block explorer. Token contracts link here."],
  ["listings", "The exchange each underlying share is listed on. Checked on December 16, 2026, not read live."],
] as const;

export default function Page() {
  return (
    <DocPage href="/docs/data-sources">
      <DocSection id="sources" title="Where each figure comes from">
        <p>Every price and figure is read live from one of these sources.</p>
        <dl className="border-b">
          {list.map(([key, text]) => (
            <div key={key} className="grid grid-cols-1 gap-x-8 gap-y-1 border-t py-4 sm:grid-cols-[14rem_1fr]">
              <dt>
                <a href={sources[key].url} target="_blank" rel="noreferrer" className={docLink}>
                  {sources[key].label}
                </a>
              </dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
      </DocSection>
      <DocSection id="freshness" title="How fresh it is">
        <p>Readings are kept for a moment so that many visitors do not overload the sources.</p>
        <p>
          Visitors also share the figures on the pages for about 30 seconds. After a quiet spell, the first visitor may
          get figures that are up to 10 minutes old. Answers from the agent do not use these shared figures.
        </p>
        <div className="overflow-x-auto">
          <table className="ledger min-w-[34rem] text-[0.9375rem]">
            <thead>
              <tr>
                <th>Figure</th>
                <th>If the source fails, reused for about</th>
                <th className="hl w-36">Read again after</th>
              </tr>
            </thead>
            <tbody>
              {freshness.map(({ figure, again, reused }) => (
                <tr key={figure}>
                  <th scope="row" className="text-foreground">
                    {figure}
                  </th>
                  <td>{reused}</td>
                  <td className="hl">{again}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </DocSection>
      <DocSection id="affiliation" title="Affiliation">
        <Note>
          {site.name} is an independent project. It is not affiliated with or endorsed by any of these sources. If one of
          them is wrong, {site.name} is wrong in the same way.
        </Note>
      </DocSection>
    </DocPage>
  );
}
