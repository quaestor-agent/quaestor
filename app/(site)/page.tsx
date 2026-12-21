import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { AskButton } from "@/components/ask/ask-button";
import { BusiestTokens, NextActions, ValueMap } from "@/components/chain-now";
import { FeedDrawing, LayersDrawing, QuotesDrawing, ReadingDrawing, SplitDrawing, WalletDrawing } from "@/components/iso";
import { FixedMosaic } from "@/components/fixed-mosaic";
import { LiveDemo, Pulse } from "@/components/home-live";
import { SideMosaic } from "@/components/page-head";
import { TokenLogo } from "@/components/token-logo";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { WalletButton } from "@/components/wallet-button";
import { site } from "@/lib/site";

const wrap = "mx-auto max-w-[76rem] px-4 sm:px-6";
const heading = "font-heading text-[clamp(2rem,3vw,2.625rem)] leading-[1.12]";
const cell = "text-[1.375rem] leading-tight font-medium tracking-tight";
const body = "mt-3 leading-relaxed text-muted-foreground";
const heroArt = "inset-x-0 bottom-0 h-[58vw] w-full sm:h-full";

/** From `freshness` in lib/site.ts, in fewer words. */
const fresh = [
  ["Latest block", "every 10 sec"],
  ["Token prices", "every minute"],
  ["Token supply", "every 2 min"],
  ["DEX volume", "every 5 min"],
];

export default function Home() {
  return (
    <>
      <section className="relative isolate overflow-hidden border-b">
        <FixedMosaic layout="hero" className={heroArt} />
        <div className="mx-auto flex min-h-[calc(100dvh-4rem)] max-w-[64rem] flex-col items-center justify-center px-4 pt-14 pb-[66vw] text-center sm:pb-[clamp(13rem,16vw,18rem)]">
          <h1 className="font-heading text-[clamp(2.125rem,10.2vw,3.25rem)] leading-[1.08] lg:text-[clamp(3.5rem,4.7vw,4.75rem)] lg:whitespace-nowrap">
            Watch it move. <br className="lg:hidden" />
            Ask what it means.
          </h1>
          <p className="mt-5 max-w-[35rem] text-lg leading-snug text-balance text-muted-foreground">
            {site.name} is an agent for tokenized stocks on Base. <br className="hidden sm:block" />
            Live token prices, onchain feeds and supply behind every answer.
          </p>
          <div className="mt-9 grid w-full max-w-[36rem] grid-cols-2 gap-3">
            <AskButton className="h-12 text-base">
              Ask the agent <ArrowRight />
            </AskButton>
            <WalletButton label="Connect wallet" className="h-12 bg-background/80 text-base" />
            <div className="col-span-2 border bg-card px-4 py-3.5">
              <Pulse />
            </div>
          </div>
        </div>
      </section>

      <section className={`${wrap} pt-24 lg:pt-28`}>
        <h2 className={heading}>First the reading. Then the answer.</h2>
        <div className="mt-10 grid grid-cols-1 border lg:grid-cols-3">
          <div className="relative overflow-hidden border-b p-7 sm:p-9 lg:col-span-2 lg:min-h-[25rem] lg:border-r">
            <div className="lg:max-w-[18.5rem]">
              <h3 className={cell}>It reads before it writes</h3>
              <p className={body}>
                Click Ask and it fetches what your question needs: the token price, the multiplier, the onchain price,
                the supply and the latest block. Only then is the question passed on, with those
                figures attached.
              </p>
            </div>
            <ReadingDrawing className="mt-6 w-full lg:absolute lg:top-10 lg:-right-14 lg:mt-0 lg:w-[31.5rem]" />
          </div>
          <div className="flex flex-col border-b p-7 sm:p-9">
            <h3 className={cell}>Every Tokenized Stock</h3>
            <p className={body}>Name one by ticker or by company. Up to six fit in one question.</p>
            <ul className="mt-auto grid grid-cols-2 gap-x-4 gap-y-3 pt-10">
              {["NVDAc", "TSLAc", "AAPLc", "GOOGLc", "METAc", "MSFTc", "AMDc", "PLTRc"].map((symbol) => (
                <li key={symbol}>
                  <Link href={`/tokens?t=${symbol}`} className="group flex items-center gap-3 font-medium">
                    <TokenLogo symbol={symbol} className="transition-colors group-hover:bg-foreground group-hover:text-background" />
                    {symbol}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-col border-b p-7 sm:p-9 lg:border-r lg:border-b-0">
            <h3 className={cell}>A time on every figure</h3>
            <p className={body}>Each one shows when it was read. For an answer, the agent reads them again this often.</p>
            <ul className="mt-auto pt-10">
              {fresh.map(([figure, again]) => (
                <li key={figure} className="flex items-baseline justify-between gap-4 border-t py-3">
                  {figure} <span className="font-mono text-xs text-muted-foreground">{again}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="relative overflow-hidden p-7 sm:p-9 lg:col-span-2 lg:min-h-[25rem]">
            <LayersDrawing className="mx-auto mb-6 w-full max-w-[24rem] lg:absolute lg:top-5 lg:left-9 lg:mb-0" />
            <div className="lg:ml-auto lg:max-w-[18.5rem]">
              <h3 className={cell}>A gap stays a gap</h3>
              <p className={body}>
                When a source fails, its last reading is reused for a short while. After that the figure says “not read,”
                on the page and in the answer. Nothing is filled in with a guess.
              </p>
              <Link href="/#limits" className="mt-5 inline-block border-b border-input pb-0.5 hover:border-foreground">
                What it will not do
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className={`${wrap} pt-24 lg:pt-28`}>
        <h2 className={heading}>From question to answer</h2>
        <LiveDemo />
      </section>

      <section className={`${wrap} pt-24 lg:pt-28`}>
        <h2 className={heading}>What it can see</h2>
        <ul className="mt-10 grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
          {sees.map(({ title, text, Art }) => (
            <li key={title}>
              <Art className="w-full max-w-[17rem]" />
              <h3 className="mt-5 text-xl font-medium tracking-tight">{title}</h3>
              <p className="mt-2 leading-relaxed text-muted-foreground">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section id="chain" className={`${wrap} scroll-mt-16 pt-24 lg:pt-28`}>
        <h2 className={heading}>Base, right now</h2>
        <ValueMap />
      </section>

      <Beside title="Most traded onchain" text="Ranked by DEX trading on Base over the last day. The price of one token follows the share price times its multiplier.">
        <BusiestTokens />
      </Beside>

      <Beside id="dividends" title="Next dividends and splits" text="Each one changes how many shares a token stands for.">
        <NextActions />
      </Beside>

      <Beside id="limits" title="What it does, and what it won’t">
        <Accordion type="single" collapsible defaultValue="trade">
          {limits.map((item) => (
            <AccordionItem key={item.id} value={item.id}>
              <AccordionTrigger className="py-5 text-xl tracking-tight">{item.question}</AccordionTrigger>
              <AccordionContent className="max-w-[62ch] pb-6 pl-9 text-base leading-relaxed text-muted-foreground">
                {item.answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </Beside>

      <section className="relative isolate mt-24 overflow-hidden border-t lg:mt-28">
        <SideMosaic layout="closing" />
        <div className={`${wrap} pt-20 pb-60 lg:py-32`}>
          <h2 className={heading}>Pick a number. Ask about it.</h2>
          <p className="mt-4 max-w-[30rem] text-lg leading-snug text-muted-foreground">
            No account and no wallet needed. Ten questions every ten minutes.
          </p>
          <div className="mt-8 grid max-w-[30rem] grid-cols-2 gap-3">
            <AskButton className="h-12 text-base">
              Ask the agent <ArrowRight />
            </AskButton>
            <Button variant="outline" className="h-12 bg-background/80 text-base" asChild>
              <Link href="/tokens">Tokenized Stocks</Link>
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}

/** Title and a few words on the left third, the table or list on the rest. */
function Beside({ id, title, text, children }: { id?: string; title: string; text?: string; children: React.ReactNode }) {
  return (
    <section id={id} className={`${wrap} grid scroll-mt-4 grid-cols-1 gap-x-14 gap-y-8 pt-24 lg:grid-cols-[1fr_2fr] lg:pt-28`}>
      <div>
        <h2 className={heading}>{title}</h2>
        {text && <p className="mt-4 max-w-[44ch] leading-relaxed text-muted-foreground">{text}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

const sees = [
  { title: "Token prices", text: "The price of every token, how far it moved in a day, and its DEX pools.", Art: QuotesDrawing },
  { title: "Onchain feeds", text: "The price last recorded on Base, and how old it is.", Art: FeedDrawing },
  { title: "Dividends and splits", text: "What is coming up, and how it will move a token’s multiplier.", Art: SplitDrawing },
  { title: "Your wallet, if you like", text: "Ask about the tokens you hold. It does not trade and holds no keys.", Art: WalletDrawing },
];

const limits = [
  {
    id: "trade",
    question: "Can it trade for me?",
    answer:
      "No. It does not trade and holds no keys. Typing “buy” gets you an explanation, not an order.",
  },
  {
    id: "advice",
    question: "Will it tell me what to buy?",
    answer:
      "No. It does not predict prices or recommend anything. It can show you how far a pool price sits from the token price or how old a price is, and leave the decision with you.",
  },
  {
    id: "why",
    question: "Does it know why a price moved?",
    answer:
      "Not from what it reads. It sees prices, pools, supply and dividends, not news. Ask why something moved and it will tell you the cause is not in its figures.",
  },
  {
    id: "missing",
    question: "What happens when a source is down?",
    answer:
      "The last reading is kept for a short while, with the time it was taken. After that the figure is marked “not read,” on the page and in the answer. It is never filled in with an estimate.",
  },
  {
    id: "share",
    question: "Is a Tokenized Stock the same as a share?",
    answer:
      "It tracks one, but the two prices can differ. Dividends and splits go into a multiplier, so one token can stand for more than one share. After a split it can be several.",
  },
];
