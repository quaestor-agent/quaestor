import type { Metadata } from "next";

import { DocPage, DocSection, docStrong } from "@/components/docs/doc-page";

export const metadata: Metadata = { title: "Glossary" };

const glossary = [
  ["Tokenized Stock", "A token on Base, issued by Coinbase, that follows the price of one US-listed stock or fund."],
  ["Multiplier", "How many shares one token stands for. Dividends and splits change it."],
  ["24h move", "How far the token price moved over the last 24 hours."],
  ["DEX premium", "How far the last trade in a token’s DEX pool sits above or below its token price."],
  ["Exchange", "The market where the share behind a token is listed, such as Nasdaq or NYSE. The token itself is not traded there."],
  ["DEX pool", "Money set aside on a decentralized exchange so that a token can be bought and sold. Its last trade gives an onchain price."],
  ["Price feed", "A price that Chainlink writes to the chain, where apps and contracts can read it."],
  ["Block", "A batch of transactions added to the chain. A rising number means the chain is running."],
  ["Gas", "The fee for a transaction. Gwei is the small unit it is counted in."],
  ["DEX", "A decentralized exchange: trading through contracts instead of a company’s order book."],
  ["Value locked", "The total value of everything deposited in apps on the chain."],
  ["RPC", "The address a site uses to read a blockchain."],
];

export default function Page() {
  return (
    <DocPage href="/docs/glossary">
      <DocSection id="terms">
        <dl className="border-b">
          {glossary.map(([term, meaning]) => (
            <div key={term} className="grid grid-cols-1 gap-x-8 gap-y-1 border-t py-4 sm:grid-cols-[10rem_1fr]">
              <dt className={docStrong}>{term}</dt>
              <dd>{meaning}</dd>
            </div>
          ))}
        </dl>
      </DocSection>
    </DocPage>
  );
}
