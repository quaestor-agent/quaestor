import { Mosaic, type MosaicLayout } from "@/components/mosaic";
import { DEFAULT_LOGOS, LOGOS } from "@/lib/logos";

const FIXED = DEFAULT_LOGOS.map((symbol) => ({ symbol, ...LOGOS[symbol] }));

/** Moving tiles, some with the logo of a much traded Tokenized Stock. */
export function FixedMosaic(props: { layout: MosaicLayout; className?: string }) {
  return <Mosaic {...props} logos={FIXED} />;
}
