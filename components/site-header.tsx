"use client";

import { ArrowRight, Menu } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import { Mark } from "@/components/mark";
import { GitHubButton, XButton } from "@/components/social";
import { Button } from "@/components/ui/button";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";
import { Sheet, SheetContent, SheetDescription, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { WalletButton } from "@/components/wallet-button";
import { useWallet } from "@/components/wallet-provider";
import { site } from "@/lib/site";
import { cn } from "@/lib/utils";

const reads = [
  { href: "/tokens", title: "Tokenized Stocks", text: "Price, pools and onchain feed for every one" },
  { href: "/#chain", title: "Base", text: "Latest block, volume and value locked" },
  { href: "/#dividends", title: "Dividends and splits", text: "What is about to change a token's multiplier" },
];

/** The "What it reads" menu sits between these two groups. */
const before = [
  { href: "/how-it-works", title: "How it works" },
  { href: "/", title: "Overview" },
  { href: "/ask", title: "Ask AI" },
];
const after = [
  { href: "/safety", title: "Safety" },
  { href: "/whitepaper", title: "Whitepaper" },
  { href: "/qua", title: site.ticker },
  { href: "/docs", title: "Docs" },
];

const item = "bg-transparent px-2.5 xl:px-3 font-normal text-muted-foreground hover:bg-transparent focus:bg-transparent data-open:bg-transparent";

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { address } = useWallet();
  return (
    <header className="sticky top-0 z-30 border-b bg-background/90 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[76rem] items-center gap-3 px-4 sm:px-6 lg:grid lg:grid-cols-[1fr_auto_1fr]">
        <Link href="/" className="mr-auto flex items-center gap-2.5">
          <Mark className="size-7" />
          <span className="text-lg font-medium tracking-tight">{site.name}</span>
        </Link>

        <NavigationMenu viewport={false} className="hidden lg:flex">
          <NavigationMenuList>
            {before.map((item) => (
              <NavItem key={item.href} {...item} active={pathname === item.href} />
            ))}
            <NavigationMenuItem>
              <NavigationMenuTrigger className={cn(item, pathname === "/tokens" && "text-foreground")}>
                What it reads
              </NavigationMenuTrigger>
              <NavigationMenuContent>
                <ul className="w-80">
                  {reads.map((item) => (
                    <li key={item.href}>
                      <NavigationMenuLink asChild>
                        <Link href={item.href} className="flex-col items-start gap-0.5">
                          <span className="font-medium">{item.title}</span>
                          <span className="text-muted-foreground">{item.text}</span>
                        </Link>
                      </NavigationMenuLink>
                    </li>
                  ))}
                </ul>
              </NavigationMenuContent>
            </NavigationMenuItem>
            {after.map((item) => (
              <NavItem key={item.href} {...item} active={pathname === item.href} />
            ))}
          </NavigationMenuList>
        </NavigationMenu>

        <div className="flex items-center justify-end gap-2">
          <GitHubButton className="size-9" />
          {/* Once a wallet is connected, its address and balances take this place. */}
          {address ? (
            <WalletButton className="h-9 px-4" />
          ) : (
            <Button className="h-9 px-4" asChild>
              <Link href="/docs">
                Get started <ArrowRight />
              </Link>
            </Button>
          )}
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon" className="size-11 lg:size-9" aria-label="Menu">
              <Menu className="size-5" />
            </Button>
          </SheetTrigger>
          <SheetContent className="overflow-y-auto bg-background p-6">
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <SheetDescription className="sr-only">Pages on {site.name}</SheetDescription>
            <nav className="mt-8 flex flex-col">
              {[...before, ...reads, ...after].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setOpen(false)}
                  className="border-b py-4 text-lg"
                >
                  {item.title}
                </Link>
              ))}
            </nav>
            <div className="flex gap-2">
              <WalletButton label="Connect wallet" className="h-11 flex-1 text-base" />
              <XButton />
              <GitHubButton variant="outline" className="size-11" />
            </div>
          </SheetContent>
        </Sheet>
        </div>
      </div>
    </header>
  );
}

function NavItem({ href, title, active }: { href: string; title: string; active: boolean }) {
  return (
    <NavigationMenuItem>
      <NavigationMenuLink asChild>
        <Link
          href={href}
          aria-current={active ? "page" : undefined}
          className={cn(navigationMenuTriggerStyle(), item, active && "text-foreground")}
        >
          {title}
        </Link>
      </NavigationMenuLink>
    </NavigationMenuItem>
  );
}
