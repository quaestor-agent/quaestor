import Link from "next/link";

import { Mark } from "@/components/mark";
import { CommunityLinks } from "@/components/social";
import { site } from "@/lib/site";

const groups = [
  {
    title: "Product",
    links: [
      { href: "/how-it-works", label: "How it works" },
      { href: "/ask", label: "Ask AI" },
      { href: "/tokens", label: "Stock Tokens" },
      { href: "/qua", label: site.ticker },
    ],
  },
  {
    title: "Read more",
    links: [
      { href: "/docs", label: "Docs" },
      { href: "/whitepaper", label: "Whitepaper" },
      { href: "/safety", label: "Safety" },
      { href: "/privacy", label: "Privacy" },
    ],
  },
];

const item = "text-muted-foreground transition-colors hover:text-foreground";

export function SiteFooter() {
  return (
    <footer className="border-t">
      <div className="mx-auto grid max-w-[76rem] grid-cols-2 gap-x-6 gap-y-10 px-4 py-14 text-sm sm:px-6 md:grid-cols-3 lg:grid-cols-[2fr_1fr_1fr_1fr]">
        <div className="col-span-2 flex items-center gap-5 self-center md:col-span-3 lg:col-span-1 lg:pr-12">
          <p className="flex shrink-0 items-center gap-2.5 text-lg font-medium tracking-tight">
            <Mark className="size-7" /> {site.name}
          </p>
          <p className="max-w-[17rem] border-l pl-5 leading-relaxed text-muted-foreground">
            An AI agent for tokenized stocks on Robinhood Chain. It reads the live figures first. Then it answers.
          </p>
        </div>
        {groups.map((group) => (
          <nav key={group.title} aria-label={group.title}>
            <p className="font-medium">{group.title}</p>
            <ul className="mt-4 space-y-3">
              {group.links.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={item}>
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        ))}
        <nav aria-label="Community">
          <p className="font-medium">Community</p>
          <CommunityLinks className="mt-4 space-y-3" />
        </nav>
      </div>
      <div className="border-t">
        {/* Room on the right for the button that opens the agent. */}
        <div className="mx-auto flex max-w-[76rem] flex-col gap-x-12 gap-y-2 px-4 py-6 pr-24 text-sm text-muted-foreground sm:flex-row sm:justify-between sm:px-6 sm:pr-24">
          <p>Not financial advice. An independent project.</p>
          <p className="shrink-0">© 2026 {site.name}</p>
        </div>
      </div>
    </footer>
  );
}
