import type { Metadata } from "next";
import Link from "next/link";

import { DocPage, DocSection, docLink, docStrong, Note } from "@/components/docs/doc-page";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: site.ticker };

export default function Page() {
  return (
    <DocPage href="/docs/qua">
      <DocSection id="utility" title="What holding it will do">
        <p>
          {site.ticker} is the planned native token of {site.name}. Holding it in your wallet is meant to be enough, with
          nothing to lock up. You sign one message to show the wallet is yours. That costs nothing and moves nothing.
        </p>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            <span className={docStrong}>More questions.</span> A higher limit than ten every ten minutes.
          </li>
          <li>
            <span className={docStrong}>Bigger questions.</span> More than six Stock Tokens in one question.
          </li>
          <li>
            <span className={docStrong}>Alerts.</span> A message when a split is coming or a spread opens up.
          </li>
          <li>
            <span className={docStrong}>A morning brief.</span> Your Stock Tokens summed up before the US market opens.
          </li>
        </ul>
        <p>
          More on the{" "}
          <Link href="/qua" className={docLink}>
            {site.ticker}
          </Link>{" "}
          page.
        </p>
      </DocSection>
      <DocSection id="status" title="Status">
        <Note title="Not launched">
          There is no contract address, no sale and no date yet, and the plan can still change. Anything sold as{" "}
          {site.ticker} today is not from {site.name}.
        </Note>
      </DocSection>
    </DocPage>
  );
}
