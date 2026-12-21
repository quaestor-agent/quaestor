import { MOST, PASS_DAYS } from "@/lib/qua";
import { site } from "@/lib/site";
import { KEPT_DAYS } from "@/lib/watch";

const data = [
  {
    what: "Your questions",
    where: `This site’s server, then OpenRouter, which passes them to Anthropic, whose AI model writes the answer. Up to ${process.env.QUA_ON ? MOST.remembers : "eight"} earlier questions and answers go along, so it can follow the conversation.`,
    kept: "The site saves nothing. The conversation lives in your open tab and is gone when you reload. OpenRouter and Anthropic handle what they receive under their own terms.",
  },
  {
    what: "Your wallet address",
    where: "This site’s server and the Base RPC, to read your balances. It is not passed to the AI model.",
    kept: process.env.QUA_ON
      ? "In your open tab, until you disconnect or reload. Once you signed in, the tab asks your wallet for it again."
      : "In your open tab, until you disconnect or reload.",
  },
  ...(process.env.QUA_ON
    ? [
        {
          what: "Your sign-in",
          where: `This site’s server, with each question, to check that the wallet is yours and read its ${site.ticker}. It is not passed to the AI model.`,
          kept: `In your browser for ${PASS_DAYS} days, or until you disconnect. The site saves only the times of your last questions, in a counter that empties itself.`,
        },
        {
          what: "Your alerts and brief",
          where: "This site’s server, and the message service of your browser’s maker, which carries the messages sealed. None of it is passed to the AI model.",
          kept: `Only if you set them up: your wallet address, the tokens you picked, the address your browser gave for messages and the last 20 messages. Until you delete them, or ${KEPT_DAYS} days after you last opened the page.`,
        },
      ]
    : []),
  {
    what: "Your balances",
    where: "OpenRouter and Anthropic, together with each question you ask while a wallet is connected.",
    kept: "The site saves nothing. Disconnect the wallet and they are no longer sent.",
  },
  {
    what: "Your IP address",
    where: "Cloudflare, which hosts this site, to count ten questions every ten minutes.",
    kept: "The times of your last questions, in a counter that empties itself ten minutes after the newest one. Cloudflare may keep its own access logs.",
  },
];

/** What the site receives, who gets it and how long it stays. */
export function DataFlow() {
  return (
    <div className="overflow-x-auto">
      <table className="ledger min-w-[46rem] align-top">
        <thead>
          <tr>
            <th>
              <span className="sr-only">Data</span>
            </th>
            <th>Goes to</th>
            <th className="hl">Kept</th>
          </tr>
        </thead>
        <tbody>
          {data.map((row) => (
            <tr key={row.what} className="align-top">
              <th scope="row" className="w-44">
                {row.what}
              </th>
              <td className="w-[42%] leading-relaxed text-muted-foreground">{row.where}</td>
              <td className="hl leading-relaxed">{row.kept}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
