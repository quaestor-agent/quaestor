import type { Metadata } from "next";
import Link from "next/link";

import { DocPage, DocSection, docLink, docStrong, Note } from "@/components/docs/doc-page";
import { AskButton } from "@/components/ask/ask-button";

export const metadata: Metadata = { title: "Quick start" };

export default function Page() {
  return (
    <DocPage href="/docs/quick-start">
      <DocSection id="first-question" title="Ask your first question">
        <ol className="list-decimal space-y-3 pl-5 marker:text-foreground">
          <li>
            <span className={docStrong}>Open the agent.</span> Click the button in the corner of any page, or go to{" "}
            <Link href="/ask" className={docLink}>
              Ask AI
            </Link>
            .
          </li>
          <li>
            <span className={docStrong}>Type a question.</span> Use a ticker or a company name, and write in English.
            Enter sends it. Shift+Enter starts a new line.
          </li>
          <li>
            <span className={docStrong}>Add a token if you want to be exact.</span> “Add a token” lists every Stock
            Token. You can add up to six.
          </li>
          <li>
            <span className={docStrong}>Check the figures.</span> They appear above the answer, with the time they were
            read. Click “Show figures” if they are collapsed.
          </li>
        </ol>
        <AskButton className="h-11 px-6 text-base">Ask the agent</AskButton>
      </DocSection>
      <DocSection id="follow-up" title="Follow up">
        <p>
          Short follow-ups work, such as “and the multiplier?” It remembers which token you were talking about. Start a new
          conversation to clear that.
        </p>
        <Note title="Limit">Each visitor can ask ten questions every ten minutes.</Note>
      </DocSection>
    </DocPage>
  );
}
