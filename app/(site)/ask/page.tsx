import type { Metadata } from "next";

import { AskDesk } from "@/components/ask/ask-desk";

export const metadata: Metadata = { title: "Ask AI" };

export default function AskPage() {
  return <AskDesk />;
}
