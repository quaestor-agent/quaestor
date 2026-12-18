"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { docGroups } from "@/lib/docs";
import { cn } from "@/lib/utils";

export function DocsSidebar({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Docs" className="space-y-5">
      {docGroups.map((group) => (
        <details key={group.title} open className="group">
          <summary className="flex cursor-pointer list-none items-center justify-between py-1 font-mono text-xs tracking-[0.08em] text-muted-foreground uppercase [&::-webkit-details-marker]:hidden">
            {group.title}
            <ChevronDown aria-hidden className="size-4 -rotate-90 transition-transform group-open:rotate-0" />
          </summary>
          <ul className="mt-1.5 border-l pl-2">
            {group.pages.map((page) => (
              <li key={page.href}>
                <Link
                  href={page.href}
                  onClick={onNavigate}
                  aria-current={pathname === page.href ? "page" : undefined}
                  className={cn(
                    "block px-2.5 py-2 text-base lg:py-1.5 lg:text-sm",
                    pathname === page.href
                      ? "bg-primary font-medium text-primary-foreground"
                      : "text-foreground/85 hover:text-foreground",
                  )}
                >
                  {page.title}
                </Link>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </nav>
  );
}
