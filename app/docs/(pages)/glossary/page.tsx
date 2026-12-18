import type { Metadata } from "next";

import { DocPage, DocSection, docStrong } from "@/components/docs/doc-page";

export const metadata: Metadata = { title: "Glossary" };

const glossary = [
  ["Stock Token", "A token on Robinhood Chain that follows the price of one US-listed stock or fund."],
  ["Multiplier", "How many shares one token stands for. Dividends and splits change it."],
  ["Bid and ask", "The highest price a buyer offers and the lowest a seller accepts."],
  ["Midpoint", "Halfway between bid and ask. The site uses it as the share price."],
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
