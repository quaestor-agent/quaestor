import type { Metadata } from "next";
import Link from "next/link";

import { Chapters, type Chapter } from "@/components/chapters";
import { DataFlow } from "@/components/data-flow";
import { PageHead } from "@/components/page-head";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy",
  description: `What ${site.name} receives when you use it, who else sees it and how long it stays.`,
};

const link = "text-foreground underline decoration-foreground/40 underline-offset-4 hover:decoration-foreground";
const strong = "font-medium text-foreground";

const chapters: Chapter[] = [
  { id: "data", title: "What the site receives", body: <DataFlow /> },
  {
    id: "never",
    title: "What it never collects",
    body: (
      <ul className="list-disc space-y-2.5 pl-5">
        <li>Your name, email or phone number. There is no account to make.</li>
        <li>Cookies, ad trackers or visitor statistics. The site uses none.</li>
        <li>{process.env.QUA_ON ? "Your seed phrase or private key." : "Your seed phrase, private key or signature."}</li>
      </ul>
    ),
  },
  {
    id: "others",
    title: "Who else is involved",
    body: (
      <ul className="space-y-3">
        <li>
          <span className={strong}>OpenRouter</span> receives your questions, and your Stock Token balances while a wallet
          is connected, and passes them on to Anthropic.
        </li>
        <li>
          <span className={strong}>Anthropic</span> runs the AI model that writes the answers.
        </li>
        <li>
          <span className={strong}>The Robinhood Chain RPC</span> receives your wallet address when the site looks up
          your balances.
          {process.env.QUA_ON && ` PublicNode, another node of the same chain, may receive it when the site reads your ${site.ticker}.`}
        </li>
        {process.env.QUA_ON && (
          <li>
            <span className={strong}>Google, Mozilla, Microsoft or Apple</span>, whichever makes your browser, delivers
            your alerts and brief if you turn them on. They cannot read what is in them.
          </li>
        )}
        <li>
          <span className={strong}>Cloudflare</span> hosts the site and sees your IP address, as with any website.
        </li>
        <li>
          <span className={strong}>X</span> is only involved when you click a link that goes there.
        </li>
      </ul>
    ),
  },
  {
    id: "choices",
    title: "What you can do",
    body: (
      <ul className="list-disc space-y-2.5 pl-5">
        <li>Leave the wallet disconnected. Everything except questions about your own holdings still works.</li>
        <li>Keep names, passwords and other private details out of your questions.</li>
        <li>
          {process.env.QUA_ON
            ? "Reload the page to clear the conversation. Disconnect the wallet to clear its address and your sign-in."
            : "Reload the page to clear the conversation and the wallet address from your tab."}
        </li>
        {process.env.QUA_ON && <li>Delete your alerts and brief at the bottom of the Alerts and brief page.</li>}
      </ul>
    ),
  },
  {
    id: "contact",
    title: "Questions and changes",
    body: (
      <p>
        Ask on{" "}
        <a href={site.xUrl} target="_blank" rel="noreferrer" className={link}>
          X
        </a>
        . If the site starts to handle data differently, this page changes with it. Last changed on December 16, 2026. See
        also{" "}
        <Link href="/safety" className={link}>
          Safety
        </Link>
        .
      </p>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <>
      <PageHead title="Privacy" art="closing">
        <p>No account, no cookies, no trackers. Here is what the site does receive, who sees it and how long it stays.</p>
      </PageHead>
      <Chapters chapters={chapters} />
    </>
  );
}
