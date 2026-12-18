import { FixedMosaic } from "@/components/fixed-mosaic";
import type { MosaicLayout } from "@/components/mosaic";

const place = "inset-x-0 bottom-0 h-44 w-full lg:inset-y-0 lg:right-0 lg:left-auto lg:h-full lg:w-[min(46vw,44rem)]";

/** Tiles on the right of a section, or under its text on a phone. */
export function SideMosaic({ layout }: { layout: MosaicLayout }) {
  return <FixedMosaic layout={layout} className={place} />;
}

/** Opening of a reading page: title on the left, tiles on the right. */
export function PageHead({
  title,
  art,
  children,
}: {
  title: string;
  art: MosaicLayout;
  children: React.ReactNode;
}) {
  return (
    <section className="relative isolate overflow-hidden border-b">
      <SideMosaic layout={art} />
      <div className="mx-auto max-w-[76rem] px-4 pt-16 pb-60 sm:px-6 lg:py-28">
        <h1 className="font-heading text-[clamp(2.5rem,4.4vw,3.75rem)] leading-[1.1]">{title}</h1>
        <div className="mt-5 max-w-[30rem] text-lg leading-snug text-muted-foreground">{children}</div>
      </div>
    </section>
  );
}
