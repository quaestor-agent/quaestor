"use client";

import { Mark } from "@/components/mark";
import { Button } from "@/components/ui/button";

/** When a page breaks while it is being shown. */
export default function PageError() {
  return (
    <main id="main" className="flex min-h-dvh flex-1 flex-col items-center justify-center px-4 text-center">
      <Mark className="size-10" />
      <h1 className="mt-8 font-heading text-[clamp(2.25rem,5vw,3.5rem)] leading-tight">This page did not load.</h1>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button className="h-12 px-6 text-base" onClick={() => window.location.reload()}>
          Load it again
        </Button>
        <Button variant="outline" className="h-12 px-6 text-base" onClick={() => window.location.assign("/")}>
          Back to the home page
        </Button>
      </div>
    </main>
  );
}
