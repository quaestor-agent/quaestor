"use client";

import { useEffect, useState } from "react";

import type { DocSectionInfo } from "@/lib/docs";
import { cn } from "@/lib/utils";

/** Marks the section being read. */
export function OnThisPage({ sections }: { sections: DocSectionInfo[] }) {
  const [active, setActive] = useState(sections[0]?.id);
  useEffect(() => {
    const seen = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) if (entry.isIntersecting) setActive(entry.target.id);
      },
      { rootMargin: "-72px 0px -65% 0px" },
    );
    for (const { id } of sections) {
      const section = document.getElementById(id);
      if (section) seen.observe(section);
    }
    return () => seen.disconnect();
  }, [sections]);
  return (
    <nav aria-label="On this page">
      <p className="font-medium">On this page</p>
      <ul className="mt-3 space-y-2 pl-3 text-sm">
        {sections.map(({ id, title }) => (
          <li key={id}>
            <a
              href={`#${id}`}
              className={cn(active === id ? "font-medium" : "text-muted-foreground hover:text-foreground")}
            >
              {title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
