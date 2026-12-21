import { ArrowLeft, ArrowRight, ChevronRight, Info } from "lucide-react";
import Link from "next/link";

import { OnThisPage } from "@/components/docs/on-this-page";
import { docPages } from "@/lib/docs";
import { cn } from "@/lib/utils";

const column = "mx-auto w-full max-w-[48rem] px-4 sm:px-6";
export const docLink = "text-foreground underline decoration-foreground/40 underline-offset-4 hover:decoration-foreground";
export const docStrong = "font-medium text-foreground";

/** One page of the docs: title, text, contents on the right, and the way to the next page. */
export function DocPage({ href, children }: { href: string; children: React.ReactNode }) {
  const index = docPages.findIndex((page) => page.href === href);
  const page = docPages[index];
  const previous = docPages[index - 1];
  const next = docPages[index + 1];
  return (
    <div className="grid min-w-0 grid-cols-1 xl:grid-cols-[minmax(0,1fr)_17rem]">
      <div className="min-w-0">
        <details className="group border-b xl:hidden">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-sm sm:px-6 [&::-webkit-details-marker]:hidden">
            On this page <ChevronRight aria-hidden className="size-4 transition-transform group-open:rotate-90" />
          </summary>
          <ul className="space-y-2.5 px-4 pb-4 text-sm text-muted-foreground sm:px-6">
            {page.sections.map(({ id, title }) => (
              <li key={id}>
                <a href={`#${id}`}>{title}</a>
              </li>
            ))}
          </ul>
        </details>
        <div className="border-b">
          <h1 className={cn(column, "pt-10 pb-8 font-heading text-[clamp(2.125rem,3.4vw,2.75rem)] leading-tight lg:pt-14")}>
            {page.title}
          </h1>
        </div>
        <article className={cn(column, "space-y-14 py-10")}>{children}</article>
        <nav aria-label="Previous and next" className={cn(column, "grid grid-cols-1 gap-4 pb-28 sm:grid-cols-2")}>
          {previous && (
            <Link href={previous.href} className="flex items-center gap-4 border p-5 hover:border-foreground/50">
              <ArrowLeft aria-hidden className="size-4 shrink-0" />
              <span>
                <span className="block text-sm text-muted-foreground">Previous</span>
                <span className="text-xl tracking-tight">{previous.title}</span>
              </span>
            </Link>
          )}
          {next && (
            <Link
              href={next.href}
              className="flex items-center justify-end gap-4 border p-5 text-right hover:border-foreground/50 sm:col-start-2"
            >
              <span>
                <span className="block text-sm text-muted-foreground">Next</span>
                <span className="text-xl tracking-tight">{next.title}</span>
              </span>
              <ArrowRight aria-hidden className="size-4 shrink-0" />
            </Link>
          )}
        </nav>
      </div>
      <aside className="hidden border-l xl:block">
        <div className="sticky top-14 px-6 py-10">
          <OnThisPage sections={page.sections} />
        </div>
      </aside>
    </div>
  );
}

/** Without a title where a heading would only repeat the page title. */
export function DocSection({ id, title, children }: { id: string; title?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-20">
      {title && <h2 className="mb-4 font-heading text-[1.75rem] leading-tight">{title}</h2>}
      <div className="space-y-5 leading-relaxed text-muted-foreground">{children}</div>
    </section>
  );
}

export function Note({ title = "Note", children }: { title?: string; children: React.ReactNode }) {
  return (
    <div className="border-l-2 border-foreground bg-secondary/60 px-5 py-4">
      <p className="flex items-center gap-2.5 font-medium text-foreground">
        <Info aria-hidden className="size-5" /> {title}
      </p>
      <div className="mt-2">{children}</div>
    </div>
  );
}
