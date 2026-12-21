import type { Metadata } from "next";

import { DocPage, DocSection } from "@/components/docs/doc-page";

export const metadata: Metadata = { title: "Messages you may see" };

const messages = [
  ["not read", "The source did not answer, and its last reading is too old to reuse.", "Wait a minute, then reload or ask again."],
  ["no active pool", "This token has no price feed, and no DEX pool is large and sound enough to price it.", "Nothing to fix. Use the token price instead."],
  ["That is ten questions in ten minutes", "You reached the limit for one visitor.", "Wait for the time it shows."],
  ["No wallet found in this browser", "There is no wallet extension here.", "Install one, or open the site inside your wallet’s browser."],
  ["The agent is busy right now", "Too many people are asking at once.", "Click Ask again in a moment."],
  ["The agent is paused right now", "The AI part is switched off for the moment. Prices and figures still load.", "Try again later, and use the figures meanwhile."],
  ["The balances did not arrive", "Your wallet is connected, but its Tokenized Stocks could not be read.", "Close the wallet menu and open it again."],
  ["The answer was too long and got cut off", "The question covered too much.", "Ask about fewer tokens or one figure."],
  ["The agent declined that question", "The AI model refused to answer.", "Reword it, and keep to Tokenized Stocks or the chain."],
];

export default function Page() {
  return (
    <DocPage href="/docs/messages">
      <DocSection id="messages">
        <dl className="border-b">
          {messages.map(([message, meaning, action]) => (
            <div key={message} className="grid grid-cols-1 gap-x-8 gap-y-1.5 border-t py-5 sm:grid-cols-[2fr_3fr]">
              <dt className="font-mono text-sm leading-relaxed text-foreground">{message}</dt>
              <dd>
                {meaning} <span className="text-foreground">{action}</span>
              </dd>
            </div>
          ))}
        </dl>
      </DocSection>
    </DocPage>
  );
}
