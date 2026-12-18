import type { Metadata } from "next";
import Link from "next/link";

import { DocPage, DocSection, docLink, docStrong, Note } from "@/components/docs/doc-page";
import { num } from "@/lib/format";
import { MOST, PASS_DAYS, qua } from "@/lib/qua";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: site.ticker };

export default function Page() {
  return (
    <DocPage href="/docs/qua">
      <DocSection id="utility" title={process.env.QUA_ON ? "What holding it does" : "What holding it will do"}>
        <p>
          {site.ticker} is the native token of {site.name}. Holding it in your wallet is enough, with nothing to lock
          up. You sign one message to show the wallet is yours. That costs nothing and moves nothing.
        </p>
        <ul className="list-disc space-y-2 pl-6">
          <li>
            <span className={docStrong}>More questions.</span> A higher limit than ten every ten minutes.
          </li>
          <li>
            <span className={docStrong}>Bigger questions.</span> {process.env.QUA_ON ? `Up to ${MOST.tokens}` : "More than six"} Stock Tokens in one
            question.
          </li>
          <li>
            <span className={docStrong}>Alerts.</span> {process.env.QUA_ON && "Planned. "}A message when a split is coming or a
            spread opens up.
          </li>
          <li>
            <span className={docStrong}>A morning brief.</span> {process.env.QUA_ON && "Planned. "}Your Stock Tokens summed up before the
            US market opens.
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
      {process.env.QUA_ON && (
        <DocSection id="use" title="How to use it">
          <ol className="list-decimal space-y-3 pl-5 marker:text-foreground">
            <li>Connect the wallet that holds your {site.ticker}.</li>
            <li>Click your address at the top right and choose Sign in.</li>
            <li>Sign the message. It names quaestor.live, is good for {PASS_DAYS} days and moves nothing.</li>
            <li>The same menu now shows your balance and what it opens up.</li>
          </ol>
          <ul className="list-disc space-y-2 pl-6">
            {qua.levels.map((level) => (
              <li key={level.hold}>
                <span className={docStrong}>
                  From {num(level.hold)} {site.ticker}.
                </span>{" "}
                {level.questions} questions every ten minutes.
              </li>
            ))}
          </ul>
          <p>The questions are counted per wallet, however many browsers it signs in from.</p>
        </DocSection>
      )}
      <DocSection id="status" title="Status">
        <p>
          {site.ticker} launched on Robinhood Chain on December 18, 2026.{" "}
          {process.env.QUA_ON
            ? "More questions and bigger questions are open to holders. Alerts and the morning brief are planned."
            : "What holding it does is not open yet, and the plan can still change. More questions and bigger questions come first."}
        </p>
        <Note title="Contract address">
          It is not shown on this site right now. Ask on our X account before you trust an address sold as{" "}
          {site.ticker}.
        </Note>
      </DocSection>
    </DocPage>
  );
}
