import type { Metadata } from "next";

import { DocsHeader } from "@/components/docs/docs-header";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: `${site.name} Docs`, template: `%s — ${site.name} Docs` },
  description: `How to use ${site.name}: asking, reading the figures, where they come from, and connecting a wallet.`,
};

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <DocsHeader />
      <main id="main" className="flex-1">
        {children}
      </main>
    </>
  );
}
