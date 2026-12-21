import type { Metadata } from "next";
import Link from "next/link";

import { Chapters, type Chapter } from "@/components/chapters";
import { PageHead } from "@/components/page-head";
import { MOST } from "@/lib/qua";
import { freshness, site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Whitepaper",
  description: `The design of ${site.name}: what it reads, how it answers, and what you have to trust.`,
};


const sections: Chapter[] = [
  {
    id: "summary",
    title: "Summary",
    body: (
      <>
        <p>
          {site.name} is a question-and-answer agent for Coinbase’s Tokenized Stocks on Base. Before it answers, it reads
          current figures from public sources. An AI model then explains those figures, and the page shows them beside
          the answer so that anyone can check it.
        </p>
        <p>It does not trade and holds no keys, and does not predict prices or give financial advice.</p>
      </>
    ),
  },
  {
    id: "name",
    title: "The name",
    body: (
      <>
        <p>In ancient Rome a quaestor looked after the public treasury and kept its accounts.</p>
        <p>
          {site.name} takes on the same job for Tokenized Stocks. It reads the figures first, answers only from them and
          shows where each one came from.
        </p>
      </>
    ),
  },
  {
    id: "problem",
    title: "The problem",
    body: (
      <>
        <p>
          A Tokenized Stock has several prices at once: the share behind it, the token price, a price recorded onchain and the last trade in a DEX pool.
          They differ for ordinary reasons, such as a closed market or a past split, but a newcomer cannot tell an
          ordinary gap from a real one.
        </p>
        <p>
          A general AI model can explain the ideas, but its numbers come from training data and are out of date. Asked
          for a price, it may invent one. {site.name} separates the two jobs: sources supply the numbers, and the model
          supplies the explanation.
        </p>
      </>
    ),
  },
  {
    id: "price",
    title: "What a token is worth",
    body: (
      <>
        <p>Each Tokenized Stock follows one US-listed stock or fund through a multiplier, its number of shares per token.</p>
        <p className="border bg-card px-6 py-5 font-mono text-sm text-foreground">Token price = share price × multiplier</p>
        <p>
          Coinbase reinvests dividends after tax and fees, which raises the multiplier a
          little. A split changes it by the split ratio. The share trades on an exchange such as Nasdaq or NYSE, and the token
          does not. The onchain price already includes the multiplier,
          so it is compared with the token price, never with the share price.
        </p>
      </>
    ),
  },
  {
    id: "reading",
    title: "The reading",
    body: (
      <>
        <p>
          A reading is the set of figures gathered for one question. Sources are cached briefly, so that many visitors
          do not overload them.
        </p>
        <div className="overflow-x-auto">
          <table className="ledger min-w-[42rem] text-[0.9375rem]">
            <thead>
              <tr>
                <th>Figure</th>
                <th>If the source fails, reused for about</th>
                <th className="hl w-36">Read again after</th>
              </tr>
            </thead>
            <tbody className="text-foreground">
              {freshness.map(({ figure, again, reused }) => (
                <tr key={figure}>
                  <th scope="row">{figure}</th>
                  <td className="text-muted-foreground">{reused}</td>
                  <td className="hl">{again}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          Once that time has passed, the figure is marked “not read,” both on the page and in what the model receives.
        </p>
      </>
    ),
  },
  {
    id: "answer",
    title: "From question to answer",
    body: (
      <>
        <p>
          The question is searched for tickers and company names. Tokens the visitor attached come first, then those
          named in the question, then those in the question before it, up to six
          {process.env.QUA_ON && ` or ${MOST.tokens} for holders of ${site.ticker}`}. If none is found, the reading covers
          the 15 most traded tokens and four rankings of the full list: biggest 24-hour move, highest multiplier, largest
          value onchain and most traded onchain.
        </p>
        <p>
          The reading and the question are sent to an AI model together. The Privacy page names the companies that
          handle them on the way. The model’s standing instructions are short:
        </p>
        <ul className="list-disc space-y-2 pl-5">
          <li>Every figure must be in the reading, or be simple arithmetic on it.</li>
          <li>A missing figure is reported as missing, never estimated.</li>
          <li>The reading shows what a price is, not why it moved.</li>
          <li>No predictions, and nothing about what to buy, sell or hold.</li>
        </ul>
        <p>
          These are instructions to a model, not a guarantee. That is why the reading appears on the page before the
          answer does.
        </p>
      </>
    ),
  },
  {
    id: "trust",
    title: "What you have to trust",
    body: (
      <>
        <p>
          <strong className="font-medium text-foreground">The sources.</strong> Every figure comes from an
          outside source, all listed on the{" "}
          <Link
            href="/docs/data-sources"
            className="text-foreground underline decoration-foreground/40 underline-offset-4 hover:decoration-foreground"
          >
            Data sources
          </Link>{" "}
          page of the Docs. If one of them is wrong, {site.name} is wrong in the same way.
        </p>
        <p>
          <strong className="font-medium text-foreground">The server.</strong> It gathers the reading and passes it on.
          You can repeat the onchain part yourself: every token links to its contract in a block explorer.
        </p>
        <p>
          <strong className="font-medium text-foreground">The model.</strong> It can misunderstand a figure. Treat the
          reading as the evidence and the answer as commentary on it.
        </p>
        <p>
          You do not have to trust {site.name} with your assets. A connected wallet shares its address{process.env.QUA_ON ? ", and a signed sign-in message if you use " + site.ticker + "," : ""} and nothing else.
          The <Link href="/safety" className="underline underline-offset-4">Safety</Link> page lists what is sent where.
        </p>
      </>
    ),
  },
  {
    id: "boundaries",
    title: "Limits",
    body: (
      <ul className="list-disc space-y-2 pl-5">
        <li>It sees no news, company filings or social media, so it cannot say why a price moved.</li>
        <li>It covers Coinbase’s Tokenized Stocks on Base only.</li>
        <li>
          Some tokens have no price feed. Their onchain price is the last trade in a DEX pool, which can be several
          percent off when the pool is small. A few have no active pool either.
        </li>
        <li>Outside US market hours the price feeds hold the last close, so prices move little until the market opens.</li>
        <li>
          Each visitor can ask ten questions every ten minutes
          {process.env.QUA_ON && `, and holders of ${site.ticker} up to ${MOST.questions}`}.
        </li>
      </ul>
    ),
  },
  {
    id: "status",
    title: "Status",
    body: (
      <p>
        {site.name} is an independent project. It is not affiliated with or endorsed by Coinbase, Base, Nasdaq, NYSE, any service it uses or any company whose stock is mentioned. Its own token, {site.ticker}, {process.env.QUA_ON ? "is live on Base" : "is coming to Base"}. The
        code of {site.name} has not been audited by an outside firm.
      </p>
    ),
  },
];

export default function WhitepaperPage() {
  return (
    <>
      <PageHead title="Whitepaper" art="columns">
        <p>What {site.name} reads, how it turns that into an answer, and what you have to trust along the way.</p>
        <p className="mt-5 text-base text-muted-foreground">Version 1.4, December 18, 2026</p>
      </PageHead>

      <Chapters chapters={sections} numbered />
    </>
  );
}
