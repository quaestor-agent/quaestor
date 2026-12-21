"use client";

import { useEffect, useRef } from "react";

import { num, numCompact } from "@/lib/format";

const formats = { num, numCompact };

/** Shows the real value at once, then counts up to it the first time it scrolls into view. */
export function CountUp({ value, format }: { value: number; format: keyof typeof formats }) {
  const ref = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current!;
    const show = formats[format];
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    const seen = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      seen.disconnect();
      const start = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / 900);
        el.textContent = show(value * (1 - (1 - t) ** 4));
        if (t < 1) frame = requestAnimationFrame(step);
      };
      frame = requestAnimationFrame(step);
    });
    seen.observe(el);
    return () => {
      seen.disconnect();
      cancelAnimationFrame(frame);
      el.textContent = show(value);
    };
  }, [value, format]);

  return <span ref={ref}>{formats[format](value)}</span>;
}
