import { ArrowRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { AskButton } from "@/components/ask/ask-button";
import { ApiSample } from "@/components/api-sample";
import { PageHead } from "@/components/page-head";
import { Button } from "@/components/ui/button";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Builders",
  description: `The live Tokenized Stock data behind ${site.name}, as plain JSON. No key needed.`,
};

const endpoints = [
  {
    path: "/api/tokens",
    title: "Every Tokenized Stock",
    text: "Price, 24-hour move, multiplier, DEX pools, onchain supply and listing exchange for the whole list, most traded first.",
  },
  {
    path: "/api/tokens/NVDAc",
    title: "One token in full",
    text: "The same figures for one ticker, plus its onchain price feed, the price history and any dividend or split on the way.",
  },
  {
    path: "/api/pulse",
    title: "The chain right now",
    text: "Latest block, gas, value locked and DEX volume over 24 hours on Base.",
  },
] as const;

const notes = [
  ["Start", `Put ${site.url} in front of the path. No key and no sign-up.`],
  ["From where", "A server or a script. Web pages on other domains are blocked by the browser."],
  ["How fresh", "Callers share each reply for about 30 seconds, and never for more than a minute."],
  ["null", "The figure was not read. It does not mean zero."],
  ["404", "There is no Tokenized Stock with that ticker."],
  ["502 or 503", "The source did not answer. Wait a moment and try again."],
  ["429", "The site has answered as much as it can for today. Try again tomorrow."],
  ["Changes", "Fields can still change, so check what you get before you use it."],
  ["Sources", "The Data sources page in the Docs lists them. Their terms apply to what you build."],
];

const wrap = "mx-auto max-w-[76rem] px-4 sm:px-6";
const heading = "font-heading text-[clamp(2rem,3vw,2.625rem)] leading-[1.12]";
const beside = `${wrap} grid grid-cols-1 gap-x-14 gap-y-8 py-20 lg:grid-cols-[1fr_2fr] lg:py-24`;

export default function BuildersPage() {
  return (
    <>
      <PageHead title="Builders" art="steps">
        <p>The live figures behind {site.name}, as plain JSON. Use them in your own bot, sheet or dashboard.</p>
      </PageHead>

      <section className="border-b">
        <ul className={`${wrap} py-10 lg:py-16`}>
          {endpoints.map(({ path, title, text }) => (
            <li
              key={path}
              className="grid grid-cols-1 gap-x-14 gap-y-6 border-b py-10 last:border-b-0 lg:grid-cols-[1fr_1.4fr] lg:py-12"
            >
              <div>
                <h2 className="text-2xl leading-tight font-medium tracking-tight">{title}</h2>
                <p className="mt-3 max-w-[46ch] leading-relaxed text-muted-foreground">{text}</p>
              </div>
              <div className="min-w-0 border bg-card">
                <p className="border-b px-5 py-3.5 font-mono text-[0.8125rem]">
                  <span className="mr-3 text-muted-foreground">GET</span>
                  {path}
                </p>
                <ApiSample path={path} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className="border-b">
        <div className={beside}>
          <div>
            <h2 className={heading}>Good to know</h2>
            <p className="mt-4 max-w-[44ch] leading-relaxed text-muted-foreground">
              The samples above are live and shortened. The real reply has every field.
            </p>
          </div>
          <dl className="border-b">
            {notes.map(([what, text]) => (
              <div key={what} className="grid grid-cols-1 gap-x-6 gap-y-1 border-t py-5 sm:grid-cols-[10rem_1fr]">
                <dt className="text-muted-foreground">{what}</dt>
                <dd className="leading-relaxed">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className={beside}>
        <h2 className={heading}>Ready to build?</h2>
        <div>
          <p className="max-w-[56ch] leading-relaxed text-muted-foreground">
            The Docs explain every address and every field. Not sure what a figure means? Ask the agent about it.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button className="h-12 px-6 text-base" asChild>
              <Link href="/docs/data-api">
                Read the API docs <ArrowRight />
              </Link>
            </Button>
            <AskButton variant="outline" className="h-12 px-6 text-base">
              Ask the agent
            </AskButton>
          </div>
        </div>
      </section>
    </>
  );
}
