import type { Metadata } from "next";
import Link from "next/link";

import { DocPage, DocSection, docLink, docStrong, Note } from "@/components/docs/doc-page";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Introduction" };

export default function Page() {
  return (
    <DocPage href="/docs/introduction">
      <DocSection id="overview">
        <p>
          <strong className={docStrong}>{site.name} is an agent for tokenized stocks on Base.</strong> You ask
          about a Tokenized Stock or the chain, and it answers from figures it has just read.
        </p>
        <p>One Tokenized Stock has several prices at once, and it is hard to tell which one matters. {site.name} explains:</p>
        <ul className="list-disc space-y-2 pl-6">
          <li>why a token and its share have different prices</li>
          <li>how far a DEX pool trades from the token price</li>
          <li>how old the onchain price is</li>
          <li>which dividends and splits are coming up</li>
          <li>how busy Base is</li>
          <li>what the Tokenized Stocks in your wallet are worth</li>
        </ul>
      </DocSection>
      <DocSection id="how-it-fits" title="How it fits together">
        <pre className="overflow-x-auto border bg-card px-5 py-4 font-mono text-sm leading-7 text-foreground">
          {`Token prices + Base
        ↓
Live figures, each with its time
        ↓
${site.name} agent
        ↓
An answer, beside the figures it used`}
        </pre>
        <p>The figures are read first. The agent may use those numbers only, and says so when one could not be read.</p>
      </DocSection>
      <DocSection id="next-steps" title="Next steps">
        <p>
          Head to the{" "}
          <Link href="/docs/quick-start" className={docLink}>
            Quick start
          </Link>{" "}
          to ask your first question.
        </p>
        <Note>{site.name} does not trade and holds no keys. Nothing it says is financial advice.</Note>
      </DocSection>
    </DocPage>
  );
}
