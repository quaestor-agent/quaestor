import { cn } from "@/lib/utils";

/** The two halves of the logo, in a 64 by 64 square. */
export const HALVES = [
  "M19.42 17.22A25 25 0 0 1 54.78 52.58L45.59 43.39A12 12 0 0 0 28.61 26.41Z",
  "M9.22 11.42A25 25 0 0 0 44.58 46.78L35.39 37.59A12 12 0 0 1 18.41 20.61Z",
];

/** Logo: a ring cut on the diagonal, its halves slid apart. With `moving` they slide shut and open again. */
export function Mark({ className, moving }: { className?: string; moving?: boolean }) {
  return (
    <svg viewBox="1 1 62 62" fill="currentColor" aria-hidden className={cn(moving && "mark-slide", className)}>
      {HALVES.map((half) => (
        <path key={half} d={half} />
      ))}
    </svg>
  );
}
