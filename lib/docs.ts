import { site } from "./site";

export type DocSectionInfo = { id: string; title: string };
export type DocInfo = { href: string; title: string; text: string; keywords?: string[]; sections: DocSectionInfo[] };

/** The sidebar, the search, "On this page" and the Next links all read from this list. */
export const docGroups: { title: string; pages: DocInfo[] }[] = [
  {
    title: "Getting started",
    pages: [
      {
        href: "/docs/introduction",
        title: "Introduction",
        text: `What ${site.name} is and how it works.`,
        sections: [
          { id: "overview", title: "Overview" },
          { id: "how-it-fits", title: "How it fits together" },
          { id: "next-steps", title: "Next steps" },
        ],
      },
      {
        href: "/docs/quick-start",
        title: "Quick start",
        text: "Ask your first question in under a minute.",
        sections: [
          { id: "first-question", title: "Ask your first question" },
          { id: "follow-up", title: "Follow up" },
        ],
      },
      {
        href: "/docs/what-to-ask",
        title: "What to ask",
        text: "Questions that work, and questions it turns down.",
        sections: [
          { id: "good-questions", title: "Good questions" },
          { id: "turned-down", title: "Questions it turns down" },
          { id: "language", title: "Language" },
        ],
      },
    ],
  },
  {
    title: "Figures",
    pages: [
      {
        href: "/docs/figures",
        title: "Reading the figures",
        text: "What each number means, with live values.",
        keywords: ["price", "pool", "multiplier", "feed", "block", "volume", "not read"],
        sections: [
          { id: "meaning", title: "What each figure means" },
          { id: "missing", title: "When a figure is missing" },
        ],
      },
      {
        href: "/docs/data-sources",
        title: "Data sources",
        text: "Where every figure comes from and how fresh it is.",
        keywords: ["chainlink", "coinbase", "base", "defillama", "basescan", "oracle", "cache"],
        sections: [
          { id: "sources", title: "Where each figure comes from" },
          { id: "freshness", title: "How fresh it is" },
          { id: "affiliation", title: "Affiliation" },
        ],
      },
      {
        href: "/docs/glossary",
        title: "Glossary",
        text: "Short definitions of the terms used here.",
        keywords: ["tokenized stock", "stock token", "24h move", "premium", "gas", "dex", "rpc", "tvl"],
        sections: [{ id: "terms", title: "Terms" }],
      },
    ],
  },
  {
    title: "Using it",
    pages: [
      {
        href: "/docs/wallet",
        title: "Connecting a wallet",
        text: "Ask about the Tokenized Stocks you own.",
        sections: [
          { id: "connect", title: "Connect" },
          { id: "access", title: "What it can see" },
        ],
      },
      {
        href: "/docs/messages",
        title: "Messages you may see",
        text: "What each message means and what to do.",
        keywords: ["error", "limit", "busy", "declined"],
        sections: [{ id: "messages", title: "Messages" }],
      },
      {
        href: "/docs/data-api",
        title: "Data API",
        text: "The live figures as plain JSON.",
        keywords: ["developers", "json", "endpoint", "builders"],
        sections: [
          { id: "endpoints", title: "Endpoints" },
          { id: "errors", title: "Errors" },
        ],
      },
    ],
  },
  {
    title: site.ticker,
    pages: [
      {
        href: "/docs/qua",
        title: "Overview",
        text: `What holding ${site.ticker} opens up, and where it stands.`,
        keywords: ["token", "qua", "holders", "utility", "alerts", "brief", "notifications"],
        sections: [
          { id: "utility", title: process.env.QUA_ON ? "What holding it does" : "What holding it will do" },
          ...(process.env.QUA_ON ? [{ id: "use", title: "How to use it" }, { id: "alerts", title: "Alerts and the brief" }] : []),
          { id: "status", title: "Status" },
        ],
      },
    ],
  },
];

export const docPages = docGroups.flatMap((group) => group.pages);
