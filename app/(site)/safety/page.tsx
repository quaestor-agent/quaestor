import { Check, X } from "lucide-react";
import type { Metadata } from "next";

import { DataFlow } from "@/components/data-flow";
import { Mark } from "@/components/mark";
import { PageHead } from "@/components/page-head";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Safety",
  description: `What ${site.name} can see, what it cannot touch, and where your data goes.`,
};

const abilities: [what: string, without: boolean, connected: boolean][] = [
  ["Read prices, feeds and chain activity", true, true],
  ["See your wallet address", false, true],
  ["Read the Tokenized Stock balances at that address", false, true],
  ["Ask your wallet to add or switch to Base", false, true],
  process.env.QUA_ON
    ? [`Ask you to sign one message, to use your ${site.ticker}`, false, true]
    : ["Ask for a signature", false, false],
  ...(process.env.QUA_ON ? [["Show messages from your browser, once you turn them on", false, true] as [string, boolean, boolean]] : []),
  ["Move, approve or trade anything you own", false, false],
  ["See your seed phrase or private key", false, false],
];

const habits = [
  process.env.QUA_ON
    ? {
        title: "Read before you sign",
        text: `${site.name} asks for one signature only: a sign-in message that names quaestor.live and says it moves nothing. It never asks you to approve a token or send a transaction, and neither does a message it sends you. Reject anything else.`,
      }
    : {
        title: "Reject any signature request",
        text: `${site.name} asks for none today. If a wallet window asks you to sign or approve something here, close it: you may be on a copy of this site.`,
      },
  {
    title: "Keep your seed phrase to yourself",
    text: "No page, message or support account of ours will ever ask for it.",
  },
  {
    title: `Check the ${site.ticker} address`,
    text: `The contract address will only be posted on our X account, this site and GitHub. Trust no other, and compare every character.`,
  },
  {
    title: "Compare before you act",
    text: "Read the figures beside the answer, look at the time they were taken, and check the number somewhere else if it matters to you.",
  },
];

const risks = [
  "The AI can misread a figure or explain it badly, even with the right number in front of it.",
  "A source can be late or wrong. The site shows what it was given and cannot tell when a source is mistaken.",
  "Outside US market hours the price feeds hold the last close, while DEX pools keep trading and can drift away from it.",
  "No outside firm has audited this site’s code.",
];

const heading = "font-heading text-[clamp(2rem,3vw,2.625rem)] leading-[1.12]";

const beside = "mx-auto grid max-w-[76rem] grid-cols-1 gap-x-14 gap-y-8 px-4 sm:px-6 lg:grid-cols-[1fr_2fr]";

function YesNo({ yes }: { yes: boolean }) {
  const Icon = yes ? Check : X;
  return (
    <>
      <Icon aria-hidden className={yes ? "mx-auto size-4" : "mx-auto size-4 text-muted-foreground"} />
      <span className="sr-only">{yes ? "Yes" : "No"}</span>
    </>
  );
}

export default function SafetyPage() {
  return (
    <>
      <PageHead title="Safety" art="shield">
        <p>
          {site.name} reads and explains. It does not trade and holds no keys. Here is what it sees, where that
          goes, and what can still go wrong.
        </p>
      </PageHead>

      <section className="border-b">
        <div className={`${beside} py-20 lg:py-24`}>
          <div>
            <h2 className={heading}>Your wallet</h2>
            <p className="mt-4 max-w-[44ch] leading-relaxed text-muted-foreground">
              Connecting is optional. Everything except questions about your own holdings works without it.{" "}
              {process.env.QUA_ON
                ? `Using your ${site.ticker} takes one signed message, which costs nothing and can move nothing.`
                : "The site has no code that asks for a signature."}
            </p>
          </div>
          <table className="ledger">
            <thead>
              <tr>
                <th>
                  <span className="sr-only">What the site can do</span>
                </th>
                <th className="w-24 text-center sm:w-32">No wallet</th>
                <th className="hl w-28 text-center sm:w-36">
                  <Mark className="mx-auto mb-3 size-5" />
                  Connected
                </th>
              </tr>
            </thead>
            <tbody>
              {abilities.map(([what, without, connected]) => (
                <tr key={what}>
                  <th scope="row">{what}</th>
                  <td>
                    <YesNo yes={without} />
                  </td>
                  <td className="hl">
                    <YesNo yes={connected} />
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot aria-hidden>
              <tr>
                <td />
                <td />
                <td className="hl" />
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <section className="border-b">
        <div className="mx-auto max-w-[76rem] px-4 py-20 sm:px-6 lg:py-24">
          <h2 className={heading}>Where your data goes</h2>
          <div className="mt-10">
            <DataFlow />
          </div>
        </div>
      </section>

      <section className="border-b">
        <div className="mx-auto max-w-[76rem] px-4 py-20 sm:px-6 lg:py-24">
          <h2 className={heading}>Four habits that protect you</h2>
          <ul className="mt-10 grid grid-cols-1 border md:grid-cols-2 [&>li]:border-b [&>li]:p-7 sm:[&>li]:p-9 [&>li:last-child]:border-b-0 md:[&>li:nth-child(3)]:border-b-0 md:[&>li:nth-child(odd)]:border-r">
            {habits.map((habit) => (
              <li key={habit.title}>
                <h3 className="text-[1.375rem] leading-tight font-medium tracking-tight">{habit.title}</h3>
                <p className="mt-2.5 max-w-[52ch] leading-relaxed text-muted-foreground">{habit.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className={`${beside} py-20 lg:py-24`}>
        <h2 className={heading}>What can still go wrong</h2>
        <ul className="border-b">
          {risks.map((risk) => (
            <li key={risk} className="border-t py-5 leading-relaxed">
              {risk}
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
