"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { docGroups } from "@/lib/docs";

export function DocsSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key.toLowerCase() !== "k" || !(event.ctrlKey || event.metaKey)) return;
      event.preventDefault();
      setOpen((was) => !was);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (href: string) => {
    setOpen(false);
    router.push(href);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search the docs"
        className="flex h-9 items-center gap-2.5 text-sm text-muted-foreground hover:text-foreground max-sm:size-11 max-sm:justify-center sm:w-full sm:max-w-sm sm:border sm:bg-card sm:px-3"
      >
        <Search aria-hidden className="size-4 max-sm:size-5" />
        <span className="max-sm:hidden">Search</span>
        <kbd className="ml-auto bg-secondary px-1.5 py-0.5 font-mono text-[0.6875rem] max-sm:hidden">Ctrl K</kbd>
      </button>
      <CommandDialog open={open} onOpenChange={setOpen} title="Search the docs" description="Find a page or a section">
        <Command>
          <CommandInput placeholder="Search the docs" />
          <CommandList>
            <CommandEmpty>Nothing found.</CommandEmpty>
            {docGroups.map((group) => (
              <CommandGroup key={group.title} heading={group.title}>
                {group.pages.map((page) => (
                  <CommandItem
                    key={page.href}
                    value={`${group.title} ${page.title}`}
                    keywords={[page.text, ...(page.keywords ?? []), ...page.sections.map((section) => section.title)]}
                    onSelect={() => go(page.href)}
                  >
                    <span>
                      <span className="block font-medium">{page.title}</span>
                      <span className="block text-muted-foreground">{page.text}</span>
                    </span>
                  </CommandItem>
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
      </CommandDialog>
    </>
  );
}
