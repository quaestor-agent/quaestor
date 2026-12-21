import type { Metadata } from "next";
import Link from "next/link";

import { AskButton } from "@/components/ask/ask-button";
import { CheckDrawing, FindDrawing, GatherDrawing, StairsDrawing, WriteDrawing } from "@/components/iso";
import { LiveSum } from "@/components/live-sum";
import { Button } from "@/components/ui/button";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "How it works",
  description: `What happens between your question and the answer ${site.name} gives.`,
};

const steps = [
  {
    title: "It finds the token",
    text: "Tickers and company names both work, up to six in one question. Name none and it takes the most traded ones.",
    Art: FindDrawing,
  },
  {
    title: "It reads the figures",
    text: "Token price, onchain feed, DEX pools, supply, dividends and the latest block. If one is missing it says “not read” and never guesses.",
    Art: GatherDrawing,
  },
  {
    title: "The agent answers",
    text: "Your question and the figures go to an AI model together. It may use those numbers only.",
    Art: WriteDrawing,
  },
  {
    title: "You check it",
    text: "The same figures sit beside the answer, with the time they were read.",
    Art: CheckDrawing,
  },
];

const wrap = "mx-auto max-w-[76rem] px-4 sm:px-6";
const heading = "font-heading text-[clamp(2rem,3vw,2.625rem)] leading-[1.12]";

export default function HowItWorksPage() {
  return (
    <>
      <section className="overflow-hidden border-b">
        <div className={`${wrap} grid grid-cols-1 items-center gap-y-6 pt-16 pb-10 lg:grid-cols-[27rem_1fr] lg:py-14`}>
          <div>
            <h1 className="font-heading text-[clamp(2.5rem,4.4vw,3.75rem)] leading-[1.1]">How it works</h1>
            <p className="mt-5 max-w-[27rem] text-lg leading-snug text-muted-foreground">
              {site.name} reads Base first and answers second. Four steps take your question to a reply.
            </p>
          </div>
          <StairsDrawing className="mx-auto w-full max-w-[46rem] lg:-mr-10 lg:ml-auto" />
        </div>
      </section>

      <section className="border-b">
        <div className={`${wrap} py-20 lg:py-24`}>
          <h2 className={heading}>What happens to your question</h2>
          <ol className="mt-10 grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(({ title, text, Art }) => (
              <li key={title}>
                <Art className="w-full max-w-[17rem]" />
                <h3 className="mt-5 text-xl font-medium tracking-tight">{title}</h3>
                <p className="mt-2 leading-relaxed text-muted-foreground">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-b">
        <div className={`${wrap} py-20 lg:py-24`}>
          <h2 className={heading}>The one formula worth knowing</h2>
          <p className="mt-4 max-w-[60ch] leading-relaxed text-muted-foreground">
            A Tokenized Stock follows one share, times a multiplier. Dividends nudge the multiplier up and a split makes it
            jump, so a token and a share can have very different prices and both be right.
          </p>
          <LiveSum />
        </div>
      </section>

      <section className={`${wrap} py-20 lg:py-24`}>
        <h2 className={heading}>Try it on a real question</h2>
        <div className="mt-8 flex flex-wrap gap-3">
          <AskButton className="h-12 px-8 text-base">Ask the agent</AskButton>
          <Button variant="outline" className="h-12 px-8 text-base" asChild>
            <Link href="/whitepaper">Read the whitepaper</Link>
          </Button>
        </div>
      </section>
    </>
  );
}
