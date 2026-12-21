import { CELL, SHEET } from "@/lib/logo-sheet";
import { LOGOS } from "@/lib/logos";
import { cn } from "@/lib/utils";

/** The company's logo in one color, or the first letter of the ticker for a token listed after the logos were made. */
export function TokenLogo({ symbol, className }: { symbol: string; className?: string }) {
  // NVDAc is the NVDA token: the logo is the company's.
  const ticker = symbol.replace(/c$/, "");
  const logo = LOGOS[ticker];
  const cell = CELL.get(ticker);
  return (
    <span aria-hidden className={cn("grid size-10 shrink-0 place-items-center bg-secondary font-mono text-xs", className)}>
      {logo ? (
        <svg viewBox="0 0 24 24" fill="currentColor" style={{ width: `${(logo.size / 1.2) * 52}%` }}>
          <path d={logo.path} />
        </svg>
      ) : cell !== undefined ? (
        <span
          className="size-[84%] bg-current"
          style={{
            maskImage: `url(${SHEET.src})`,
            maskSize: `${SHEET.columns * 100}% ${SHEET.rows * 100}%`,
            maskPosition: `${((cell % SHEET.columns) / (SHEET.columns - 1)) * 100}% ${(Math.floor(cell / SHEET.columns) / (SHEET.rows - 1)) * 100}%`,
          }}
        />
      ) : (
        ticker[0]
      )}
    </span>
  );
}
