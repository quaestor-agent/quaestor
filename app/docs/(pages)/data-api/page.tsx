import type { Metadata } from "next";
import Link from "next/link";

import { DocPage, DocSection, docLink, docStrong, Note } from "@/components/docs/doc-page";
import { site } from "@/lib/site";

export const metadata: Metadata = { title: "Data API" };

const endpoints = [
  ["/api/tokens", "Every Tokenized Stock with price, 24-hour move, multiplier, DEX pool, supply and the exchange its share is listed on."],
  ["/api/tokens/NVDAc", "One token, with its onchain price feed, price history and upcoming dividends or splits."],
  ["/api/tokens/NVDAc/history", "The token price, about every hour for up to three days."],
  ["/api/pulse", "Latest block, gas, value locked and DEX volume over 24 hours."],
];

export default function Page() {
  return (
    <DocPage href="/docs/data-api">
      <DocSection id="endpoints" title="Endpoints">
        <p>
          Put <span className="font-mono text-sm text-foreground">{site.url}</span> in front of the path. No key and no sign-up.
          Callers share each reply for about 30 seconds, and never for more than a minute.
        </p>
        <dl className="border-b">
          {endpoints.map(([path, text]) => (
            <div key={path} className="grid grid-cols-1 gap-x-8 gap-y-1 border-t py-4 sm:grid-cols-[14rem_1fr]">
              <dt className="font-mono text-sm leading-relaxed text-foreground">
                <span className="mr-2 text-muted-foreground">GET</span>
                {path}
              </dt>
              <dd>{text}</dd>
            </div>
          ))}
        </dl>
        <p>
          Live samples of each reply are on the{" "}
          <Link href="/builders" className={docLink}>
            Builders
          </Link>{" "}
          page.
        </p>
      </DocSection>
      <DocSection id="errors" title="Errors">
        <ul className="list-disc space-y-2 pl-6">
          <li>
            <span className={docStrong}>404</span> There is no Tokenized Stock with that ticker.
          </li>
          <li>
            <span className={docStrong}>502</span> The source did not answer. Wait a moment and try again.
          </li>
          <li>
            <span className={docStrong}>null</span> The figure was not read. It does not mean zero.
          </li>
        </ul>
        <Note>Call it from a server or a script. Web pages on other domains are blocked by the browser.</Note>
      </DocSection>
    </DocPage>
  );
}
