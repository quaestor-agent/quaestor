import type { Metadata } from "next";

import { WatchDesk } from "@/components/watch-desk";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Alerts and brief",
  description: `Alerts and a morning brief on your Tokenized Stocks, for ${site.ticker} holders.`,
};

export default function AlertsPage() {
  return (
    <div className="mx-auto max-w-[76rem] px-4 pt-14 pb-24 sm:px-6 lg:pt-20">
      <h1 className="font-heading text-[clamp(2.5rem,4.4vw,3.75rem)] leading-[1.1]">Alerts and brief</h1>
      <p className="mt-4 mb-12 max-w-[34rem] text-lg leading-snug text-muted-foreground">
        Told when something happens with your Tokenized Stocks, and summed up before the US market opens.
      </p>
      <WatchDesk />
    </div>
  );
}
