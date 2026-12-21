import type { Metadata } from "next";

import { DocPage, DocSection } from "@/components/docs/doc-page";
import { AskThis } from "@/components/ask/ask-this";

export const metadata: Metadata = { title: "What to ask" };

const works = [
  "Why is one NVDA token worth more than one NVDA share?",
  "Is the TSLA pool price close to the token price?",
  "Which Tokenized Stocks moved the most today?",
  "How busy is Base today?",
];
const wontWork = [
  ["Will NVDA go up tomorrow?", "It does not predict prices."],
  ["Should I buy SPY?", "It does not say what to buy, sell or hold."],
  ["Why did TSLA drop?", "It reads prices, not news, so it cannot see the cause."],
  ["Swap 100 USDC to AAPL", "It cannot trade or move anything."],
];

export default function Page() {
  return (
    <DocPage href="/docs/what-to-ask">
      <DocSection id="good-questions" title="Good questions">
        <p>Click one to ask it.</p>
        <ul className="divide-y border-y">
          {works.map((question) => (
            <li key={question}>
              <AskThis question={question} />
            </li>
          ))}
        </ul>
      </DocSection>
      <DocSection id="turned-down" title="Questions it turns down">
        <ul className="divide-y border-y">
          {wontWork.map(([question, reason]) => (
            <li key={question} className="py-4">
              <span className="block text-foreground">{question}</span>
              {reason}
            </li>
          ))}
        </ul>
      </DocSection>
      <DocSection id="language" title="Language">
        <p>The agent works in English only. Ask in another language and it will ask you to write in English.</p>
      </DocSection>
    </DocPage>
  );
}
