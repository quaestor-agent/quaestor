"use client";

import { ArrowUpRight, Menu } from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import { DocsSearch } from "@/components/docs/docs-search";
import { DocsSidebar } from "@/components/docs/docs-sidebar";
import { Mark } from "@/components/mark";
import { XLogo } from "@/components/social";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { site } from "@/lib/site";

export function DocsHeader() {
  const [open, setOpen] = useState(false);
  return (
    <header className="sticky top-0 z-30 h-14 border-b bg-background/90 backdrop-blur-md">
      <div className="flex h-full items-center gap-3 px-4 sm:px-5 lg:grid lg:grid-cols-[14.5rem_minmax(0,1fr)_auto] lg:gap-6">
        <Link href="/docs" className="mr-auto flex shrink-0 items-center gap-2.5">
          <Mark className="size-6" />
          <span className="font-mono text-sm font-medium tracking-[0.08em] uppercase">{site.name} Docs</span>
        </Link>
        <DocsSearch />
        <div className="flex shrink-0 items-center gap-1 sm:gap-4">
          <a
            href={site.xUrl}
            target="_blank"
            rel="noreferrer"
            aria-label={`${site.name} on X`}
            className="p-2 max-sm:hidden"
          >
            <XLogo className="size-4" />
          </a>
          <Link
            href="/"
            className="flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground max-sm:hidden sm:border-l sm:pl-5"
          >
            Main site <ArrowUpRight aria-hidden className="size-4" />
          </Link>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="size-11 lg:hidden" aria-label="Docs menu">
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent className="overflow-y-auto bg-background p-6">
              <SheetTitle className="sr-only">Docs menu</SheetTitle>
              <SheetDescription className="sr-only">Pages in the {site.name} docs</SheetDescription>
              <div className="mt-8">
                <DocsSidebar onNavigate={() => setOpen(false)} />
                <Link href="/" className="mt-8 flex items-center gap-1.5 border-t pt-5 text-muted-foreground">
                  Main site <ArrowUpRight aria-hidden className="size-4" />
                </Link>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
