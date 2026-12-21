import type { Metadata } from "next";
import Link from "next/link";

import { LiveFigures } from "@/components/docs/live-figures";
import { DocPage, DocSection, docLink } from "@/components/docs/doc-page";

export const metadata: Metadata = { title: "Reading the figures" };

export default function Page() {
  return (
    <DocPage href="/docs/figures">
      <DocSection id="meaning" title="What each figure means">
        <p>
          You see these beside an answer and on the{" "}
          <Link href="/tokens" className={docLink}>
            Tokenized Stocks
          </Link>{" "}
          page. The numbers here are live, for NVDAc and the chain.
        </p>
        <LiveFigures />
      </DocSection>
      <DocSection id="missing" title="When a figure is missing">
        <p>
          If a source does not answer, its last reading is reused for a short while. After that the figure says “not
          read,” on the page and in the answer. It is never filled in with a guess.
        </p>
      </DocSection>
    </DocPage>
  );
}
