import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";

import { AskPanel } from "@/components/ask/ask-panel";
import { AskProvider } from "@/components/ask/ask-provider";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { WalletProvider } from "@/components/wallet-provider";
import { site } from "@/lib/site";

import "./globals.css";

// Red Hat Display and JetBrains Mono, both under the SIL Open Font License. Kept here so that a build needs no internet.
const text = localFont({ src: "./fonts/red-hat-display.woff2", variable: "--font-text", weight: "300 900" });
const code = localFont({ src: "./fonts/jetbrains-mono.woff2", variable: "--font-code", weight: "100 800" });

/** What a link to the site shows on X and in chats. */
const preview = { url: "/og.png?v=base", width: 1200, height: 630, alt: `${site.name} — ${site.tagline}` };

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} — ${site.tagline}`, template: `%s — ${site.name}` },
  description: site.description,
  alternates: { canonical: "./" },
  // Each page's own title and description are filled in by Next.
  openGraph: { type: "website", siteName: site.name, images: [preview] },
  twitter: { card: "summary_large_image", site: "@quaestor_agent", images: [preview] },
};

const ONE_ADDRESS = `if(/(^|\\.)quaestor\\.live$/.test(location.hostname)&&(location.protocol!=="https:"||location.hostname!=="quaestor.live"))location.replace("https://quaestor.live"+location.pathname+location.search+location.hash)`;

export const viewport: Viewport = { themeColor: "#000000", colorScheme: "dark" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`dark ${text.variable} ${code.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        {/* The pages are plain files, which Cloudflare hands out on every address it is asked at. */}
        <script dangerouslySetInnerHTML={{ __html: ONE_ADDRESS }} />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:bg-primary focus:px-3 focus:py-2 focus:text-primary-foreground"
        >
          Skip to content
        </a>
        <TooltipProvider>
          <WalletProvider>
            <AskProvider>
              {children}
              <AskPanel />
            </AskProvider>
          </WalletProvider>
        </TooltipProvider>
        <Toaster theme="dark" position="bottom-center" />
      </body>
    </html>
  );
}
