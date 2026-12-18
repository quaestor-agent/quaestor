import { Check, X } from "lucide-react";
import type { Metadata } from "next";

import { AlertDrawing, BriefDrawing, CoinDrawing, QuestionsDrawing, RoomDrawing } from "@/components/iso";
import { Mark } from "@/components/mark";
import { num } from "@/lib/format";
import { MOST, qua } from "@/lib/qua";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: site.ticker,
  description: `${site.ticker} is the planned token of ${site.name}: more questions, bigger questions, alerts and a morning brief. It has not launched.`,
};

const uses = [
  {
    title: "More questions",
    text: "Everyone gets ten questions every ten minutes. Holders get more, and the limit grows with the balance.",
    Art: QuestionsDrawing,
  },
  {
    title: "Bigger questions",
    text: "Six Stock Tokens fit in one question today. Holders can put a whole portfolio into one.",
    Art: RoomDrawing,
  },
  {
    title: "Alerts",
    text: "A message when a split is coming, a spread opens up or a price feed goes quiet, for the tokens you pick.",
    Art: AlertDrawing,
  },
  {
    title: "A morning brief",
    text: "The Stock Tokens in your wallet, read before the US market opens and summed up in a few lines.",
    Art: BriefDrawing,
  },
];

const compare: [what: string, today: string | boolean, holders: string | boolean][] = [
  ["Every page and live figure", true, true],
  ["Questions", "10 every 10 minutes", process.env.QUA_ON ? `Up to ${MOST.questions} every 10 minutes` : "More, by balance"],
  ["Stock Tokens in one question", "Up to 6", process.env.QUA_ON ? `Up to ${MOST.tokens}` : "A whole portfolio"],
  ["Earlier questions it remembers", "8", process.env.QUA_ON ? `${MOST.remembers}` : "More"],
  ["Alerts", false, process.env.QUA_ON ? "Planned" : true],
  ["Morning brief", false, process.env.QUA_ON ? "Planned" : true],
];

const status = [
  ["Launch", "Not launched, no date set"],
  ["Contract address", "None yet"],
  ["Sale", "None open"],
  ["What it is", "A pass for using the agent. It is not a share, follows no stock and pays nothing out."],
];

const wrap = "mx-auto max-w-[76rem] px-4 sm:px-6";
const heading = "font-heading text-[clamp(2rem,3vw,2.625rem)] leading-[1.12]";
const beside = `${wrap} grid grid-cols-1 gap-x-14 gap-y-8 py-20 lg:grid-cols-[1fr_2fr] lg:py-24`;

function Cell({ value }: { value: string | boolean }) {
  if (typeof value === "string") return value;
  const Icon = value ? Check : X;
  return (
    <>
      <Icon aria-hidden className={value ? "size-4" : "size-4 text-muted-foreground"} />
      <span className="sr-only">{value ? "Yes" : "No"}</span>
    </>
  );
}

export default function TokenPage() {
  return (
    <>
      <section className={`${wrap} pt-8 lg:pt-12`}>
        <div className="grid grid-cols-1 items-center gap-8 overflow-hidden border bg-card px-6 py-12 sm:px-10 lg:grid-cols-2 lg:px-16 lg:py-20">
          <div>
            <p className="font-mono text-xs text-muted-foreground">{`// ${site.ticker}`}</p>
            <h1 className="mt-5 font-heading text-[clamp(2.375rem,4vw,3.5rem)] leading-[1.06]">
              The native token <br />
              of {site.name}.
            </h1>
            <p className="mt-5 max-w-md text-lg leading-snug text-muted-foreground">
              {site.ticker} opens up more of the agent. Keep it in your wallet for more questions, bigger ones, alerts
              and a morning brief.
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-3 font-mono text-[0.8125rem]">
              <p className="rounded-full border bg-background px-5 py-2.5">
                <span className="mr-2.5 text-muted-foreground">CA</span>Soon
              </p>
              <p className="text-xs text-muted-foreground">Coming to Robinhood Chain</p>
            </div>
          </div>
          <CoinDrawing className="mx-auto w-full max-w-[36rem] [mask-image:radial-gradient(closest-side,#000_72%,transparent)] max-lg:-mb-4" />
        </div>
      </section>

      <section className="border-b">
        <div className={`${wrap} py-20 lg:py-24`}>
          <h2 className={heading}>What holding it will do</h2>
          <ul className="mt-10 grid grid-cols-1 gap-x-8 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
            {uses.map(({ title, text, Art }) => (
              <li key={title}>
                <Art className="w-full max-w-[17rem]" />
                <h3 className="mt-5 text-xl font-medium tracking-tight">{title}</h3>
                <p className="mt-2 leading-relaxed text-muted-foreground">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-b">
        <div className={beside}>
          <div>
            <h2 className={heading}>Free stays free</h2>
            <p className="mt-4 max-w-[44ch] leading-relaxed text-muted-foreground">
              Everything the site does today keeps working without {site.ticker}.{" "}
              {process.env.QUA_ON
                ? "The right column is what holders get, and what is still planned says so."
                : "The right column is the plan. It can still change, and the exact amounts come with the launch."}
            </p>
            <p className="mt-4 max-w-[44ch] leading-relaxed text-muted-foreground">
              Holding is enough, with nothing to lock up. You sign one message to show the wallet is yours. That costs
              nothing and moves nothing.
            </p>
            {process.env.QUA_ON && (
              <dl className="mt-6 max-w-[44ch] border-b text-sm">
                {qua.levels.map((level) => (
                  <div key={level.hold} className="flex justify-between gap-4 border-t py-3">
                    <dt className="text-muted-foreground">
                      From {num(level.hold)} {site.ticker}
                    </dt>
                    <dd>{level.questions} questions every 10 minutes</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>
          <table className="ledger">
            <thead>
              <tr>
                <th>
                  <span className="sr-only">Feature</span>
                </th>
                <th className="w-[28%]">Free</th>
                <th className="hl w-[30%]">
                  <Mark className="mb-3 size-5" />
                  With {site.ticker}
                </th>
              </tr>
            </thead>
            <tbody>
              {compare.map(([what, today, holders]) => (
                <tr key={what}>
                  <th scope="row">{what}</th>
                  <td className="text-muted-foreground">
                    <Cell value={today} />
                  </td>
                  <td className="hl">
                    <Cell value={holders} />
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot aria-hidden>
              <tr>
                <td />
                <td />
                <td className="hl" />
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      <section className={beside}>
        <div>
          <h2 className={heading}>Where it stands</h2>
          <p className="mt-4 max-w-[44ch] leading-relaxed text-muted-foreground">
            The contract address will be posted on this page. Until it is here, anything sold as {site.ticker} is not
            from us.
          </p>
        </div>
        <dl className="border-b">
          {status.map(([what, now]) => (
            <div key={what} className="grid grid-cols-1 gap-x-6 gap-y-1 border-t py-5 sm:grid-cols-[12rem_1fr]">
              <dt className="text-muted-foreground">{what}</dt>
              <dd className="leading-relaxed">{now}</dd>
            </div>
          ))}
        </dl>
      </section>
    </>
  );
}
