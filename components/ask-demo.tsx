"use client";

import { useEffect, useRef, useState } from "react";

import { cn } from "@/lib/utils";

export type DemoFigures = { question: string; rows: [label: string, value: string][]; answer: string };

const steps = [
  {
    title: "Ask in your own words",
    text: "A ticker or a company name is enough. Write in English. Questions about the chain itself work too.",
  },
  {
    title: "It reads the chain",
    text: "The token price, the multiplier, the onchain feed and the latest block are fetched before a word is written.",
  },
  {
    title: "Check the answer yourself",
    text: "The figures stay beside the answer, with the time they were read.",
  },
];

/** Ticks of 50 ms: typing, then the rows one by one, then the answer, then a pause. */
const ROW = 9;
const HOLD = 130;

/** Three steps on the left, and a window that plays them with live figures on the right. */
export function AskDemo({ question, rows, answer }: DemoFigures) {
  const starts = [0, question.length + 12, question.length + 12 + rows.length * ROW + 16];
  const end = starts[2] + HOLD;
  const [tick, setTick] = useState(0);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const frame = requestAnimationFrame(() => setTick(end - 1));
      return () => cancelAnimationFrame(frame);
    }
    let timer: ReturnType<typeof setInterval> | undefined;
    const seen = new IntersectionObserver(([entry]) => {
      clearInterval(timer);
      if (entry.isIntersecting) timer = setInterval(() => setTick((t) => (t + 1) % end), 50);
    });
    seen.observe(box.current!);
    return () => {
      clearInterval(timer);
      seen.disconnect();
    };
  }, [end]);

  const step = tick < starts[1] ? 0 : tick < starts[2] ? 1 : 2;
  const shownRows = Math.max(0, Math.ceil((tick - starts[1]) / ROW));

  return (
    <div ref={box} className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-[4fr_5.5fr] lg:gap-14">
      <ol className="lg:min-h-[21rem]">
        {steps.map((item, i) => (
          <li
            key={item.title}
            className={cn("border-t border-l-2 transition-colors last:border-b", i === step ? "border-l-foreground" : "border-l-transparent")}
          >
            <button
              type="button"
              onClick={() => setTick(starts[i])}
              aria-expanded={i === step}
              className="flex w-full items-baseline gap-5 px-6 pt-5 text-left"
            >
              <span className="font-mono text-xs text-muted-foreground">0{i + 1}</span>
              <span
                className={cn(
                  "text-xl font-medium tracking-tight transition-colors hover:text-foreground",
                  i !== step && "text-muted-foreground",
                )}
              >
                {item.title}
              </span>
            </button>
            <div
              className={cn(
                "grid pb-5 transition-[grid-template-rows] duration-300",
                i === step ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
              )}
            >
              <p className="overflow-hidden pr-6 pl-[3.9rem] leading-relaxed text-muted-foreground">
                <span className="block pt-3">{item.text}</span>
              </p>
            </div>
          </li>
        ))}
      </ol>

      <div aria-hidden className="flex min-h-[23rem] flex-col border text-[0.9375rem]">
        <div className="flex items-center gap-1.5 border-b px-4 py-3">
          <span className="size-2 bg-input" />
          <span className="size-2 bg-input" />
          <span className="size-2 bg-input" />
          <span className="ml-3 font-mono text-xs text-muted-foreground">example, live figures</span>
        </div>
        <div className="flex-1 p-5 sm:p-6">
          <p className="min-h-[3em] font-mono text-sm leading-relaxed sm:min-h-0">
            <span className="text-muted-foreground">&gt; </span>
            {question.slice(0, tick)}
            {tick < starts[1] && <span className="ml-px inline-block h-[1.1em] w-[0.5em] translate-y-[0.2em] bg-foreground" />}
          </p>
          <dl className="mt-6">
            {rows.map(([label, value], i) => (
              <div
                key={label}
                className={cn(
                  "flex justify-between gap-4 border-t py-3 transition-opacity duration-300",
                  i >= shownRows && "opacity-0",
                )}
              >
                <dt className="text-muted-foreground">{label}</dt>
                <dd className="font-mono text-sm">{value}</dd>
              </div>
            ))}
          </dl>
          <p
            className={cn(
              "border-t pt-5 text-base leading-relaxed transition-opacity duration-500",
              step < 2 && "opacity-0",
            )}
          >
            {answer}
          </p>
        </div>
      </div>
    </div>
  );
}
