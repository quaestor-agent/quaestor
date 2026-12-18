import type { Metadata } from "next";
import Link from "next/link";

import { DocPage, DocSection, docLink, Note } from "@/components/docs/doc-page";
import { PASS_DAYS } from "@/lib/qua";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Connecting a wallet" };

export default function Page() {
  return (
    <DocPage href="/docs/wallet">
      <DocSection id="connect" title="Connect">
        <p>
          You only need this to ask about tokens you own. It works with EVM wallets that run in the browser, such as an
          extension.
        </p>
        <ol className="list-decimal space-y-3 pl-5 marker:text-foreground">
          <li>On the main site, click Connect wallet on the home page or in the menu at the top right.</li>
          <li>Choose the account to share.</li>
          <li>Your wallet may ask to add Robinhood Chain or switch to it. That changes its network and nothing else.</li>
          <li>Your address now shows at the top right. Click it to see your Stock Tokens, or to disconnect.</li>
        </ol>
      </DocSection>
      <DocSection id="access" title="What it can see">
        <p>
          Your address and the Stock Tokens it holds. The{" "}
          <Link href="/privacy" className={docLink}>
            Privacy
          </Link>{" "}
          page lists who receives them.
        </p>
        <Note title={process.env.QUA_ON ? "One message, nothing else" : "Nothing to sign"}>
          {process.env.QUA_ON
            ? `To use your ${site.ticker} you sign one message, good for ${PASS_DAYS} days, that names quaestor.live and moves nothing. You are never asked to approve a token or send a transaction. If that happens, reject it and read`
            : "Nothing here asks you to sign or approve anything today. If that happens, reject it and read"}{" "}
          <Link href="/safety" className={docLink}>
            Safety
          </Link>
          .
        </Note>
      </DocSection>
    </DocPage>
  );
}
