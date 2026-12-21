import { ArrowRight, ArrowUpRight, BookOpen, Braces, Database, MessageSquare, Table2, Wallet } from "lucide-react";
import Link from "next/link";

import { FixedMosaic } from "@/components/fixed-mosaic";
import { Button } from "@/components/ui/button";
import { docPages } from "@/lib/docs";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

const cards = [
  { href: "/docs/introduction", Icon: BookOpen },
  { href: "/docs/what-to-ask", Icon: MessageSquare },
  { href: "/docs/figures", Icon: Table2 },
  { href: "/docs/data-sources", Icon: Database },
  { href: "/docs/wallet", Icon: Wallet },
  { href: "/docs/data-api", Icon: Braces },
].map((card) => ({ ...docPages.find((page) => page.href === card.href)!, Icon: card.Icon }));

export default function DocsHome() {
  return (
    <div className="mx-auto max-w-[70rem] px-4 pb-28 sm:px-6">
      <section className="grid grid-cols-1 items-center gap-12 py-14 md:grid-cols-[1fr_22rem] lg:py-16">
        <div>
          <h1 className="font-heading text-[clamp(3rem,6vw,4.5rem)] leading-none">{site.name}</h1>
          <p className="mt-6 max-w-[34rem] text-lg leading-snug text-muted-foreground">
            Ask about tokenized stocks on Base. Get an answer built on live figures.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button className="h-12 px-6 text-base" asChild>
              <Link href="/docs/introduction">
                Get started <ArrowRight />
              </Link>
            </Button>
            <Button variant="outline" className="h-12 px-6 text-base" asChild>
              <Link href="/">
                Back to main site <ArrowUpRight />
              </Link>
            </Button>
          </div>
        </div>
        <div className="relative isolate aspect-square w-full overflow-hidden border bg-card max-md:max-w-[22rem]">
          <FixedMosaic layout="pages" className="inset-0 size-full" />
        </div>
      </section>
      <ul className="grid grid-cols-1 gap-5 md:grid-cols-2 md:pb-12">
        {cards.map(({ href, title, text, Icon }, i) => (
          <li key={href} className={cn(i % 2 === 1 && "md:translate-y-12")}>
            <Link href={href} className="block h-full border p-7 transition-colors hover:border-foreground/50">
              <span className="flex items-center gap-3.5">
                <span className="flex size-9 items-center justify-center border bg-card">
                  <Icon aria-hidden className="size-4" />
                </span>
                <span className="text-xl font-medium tracking-tight">{title}</span>
              </span>
              <span className="mt-4 block text-muted-foreground">{text}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
