import Link from "next/link";

import { Mark } from "@/components/mark";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main id="main" className="flex min-h-dvh flex-1 flex-col items-center justify-center px-4 text-center">
      <Mark className="size-10" />
      <h1 className="mt-8 font-heading text-[clamp(2.25rem,5vw,3.5rem)] leading-tight">This page does not exist.</h1>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button className="h-12 px-6 text-base" asChild>
          <Link href="/">Back to the home page</Link>
        </Button>
        <Button variant="outline" className="h-12 px-6 text-base" asChild>
          <Link href="/docs">Docs</Link>
        </Button>
      </div>
    </main>
  );
}
