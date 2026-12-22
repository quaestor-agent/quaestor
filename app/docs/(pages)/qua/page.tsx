import type { Metadata } from "next";
import Link from "next/link";

import { DocPage, DocSection, docLink, docStrong, Note } from "@/components/docs/doc-page";
import { QuaAddress } from "@/components/qua-address";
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
            <span className={docStrong}>Bigger questions.</span> {process.env.QUA_ON ? `Up to ${MOST.tokens}` : "More than six"} Tokenized Stocks in one
            question.
          </li>
          <li>
            <span className={docStrong}>Alerts.</span> A message when a dividend or split is due, a spread opens up or a
            price feed goes quiet.
          </li>
          <li>
            <span className={docStrong}>A morning brief.</span> Your Tokenized Stocks summed up before the US market opens.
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
          <p>The questions are counted per wallet, however many browsers it signs in from. Alerts and the brief are the same on every level.</p>
        </DocSection>
      )}
      {process.env.QUA_ON && (
        <DocSection id="alerts" title="Alerts and the brief">
          <p>
            Open{" "}
            <Link href="/alerts" className={docLink}>
              Alerts and brief
            </Link>{" "}
            from the wallet menu. Turn messages on in your browser, then pick up to {MOST.tokens} Tokenized Stocks.
          </p>
          <ul className="list-disc space-y-2 pl-6">
            <li>
              <span className={docStrong}>Dividends and splits.</span> From 9:00 AM ET the day before one is due.
            </li>
            <li>
              <span className={docStrong}>A pool price drifts.</span> In market hours, when the token’s largest DEX pool
              trades at least 1% and three times further than usual from the token price, twice in a row. Once a day per token.
            </li>
            <li>
              <span className={docStrong}>A price feed goes quiet.</span> In market hours, when the onchain feed is two
              hours old and at least 1% away from the token price. Once a day per token.
            </li>
            <li>
              <span className={docStrong}>The morning brief.</span> Every trading day between 9:00 and 9:30 AM ET. It
              covers the Tokenized Stocks in your wallet, or the ones you picked when it holds none.
            </li>
          </ul>
          <p>
            The site looks every five minutes. The messages are worked out from the figures, and no AI writes them. They
            work in Chrome, Edge and Firefox on a computer, also while the site is closed. The browser itself has to be
            running. Everything that was sent is listed on the page too.
          </p>
          <Note title="A real message never asks for anything">
            It opens quaestor.live and nothing else. It never asks you to sign, approve or send.
          </Note>
        </DocSection>
      )}
      <DocSection id="status" title="Status">
        <p>
          {process.env.QUA_ON ? `${site.ticker} is live on Base.` : `${site.ticker} is coming to Base.`}{" "}
          {process.env.QUA_ON
            ? "All four features are open to holders."
            : "All four features are built and open the moment it launches."}
        </p>
        <Note title="Contract address">
          {process.env.QUA_ADDRESS && <QuaAddress address={process.env.QUA_ADDRESS} className="mb-3" />}
          It will only be posted on our X account, this site and GitHub. Trust no other address sold as{" "}
          {site.ticker}.
        </Note>
      </DocSection>
    </DocPage>
  );
}
