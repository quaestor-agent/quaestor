"use client";

import { useEffect, useRef, useState } from "react";

import { usd } from "@/lib/format";
import type { FeedPoint } from "@/lib/types";

const HEIGHT = 152;
const TOP = 34;
const BOTTOM = 24;

const when = (t: number, time = false) =>
  new Date(t).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "America/New_York",
    ...(time && { hour: "numeric", minute: "2-digit" }),
  });

/** A step line: between two updates the feed holds its last price, so nothing is interpolated. */
export function FeedChart({ points, of = "feed" }: { points: FeedPoint[]; of?: "feed" | "share" }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [hover, setHover] = useState<number | null>(null);

  useEffect(() => {
    const sized = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    sized.observe(box.current!);
    return () => sized.disconnect();
  }, []);

  const first = points[0];
  const last = points[points.length - 1];
  const prices = points.map((p) => p.price);
  const low = Math.min(...prices);
  const high = Math.max(...prices);
  const x = (t: number) => ((t - first.t) / (last.t - first.t || 1)) * width;
  const y = (price: number) => TOP + (1 - (price - low) / (high - low || 1)) * (HEIGHT - TOP - BOTTOM);

  let line = `M0 ${y(first.price).toFixed(1)}`;
  for (const p of points.slice(1)) line += `H${x(p.t).toFixed(1)}V${y(p.price).toFixed(1)}`;

  const shown = points[hover ?? points.length - 1];
  const move = (clientX: number) => {
    const left = box.current!.getBoundingClientRect().left;
    const t = first.t + ((clientX - left) / width) * (last.t - first.t);
    setHover(Math.max(0, points.findLastIndex((p) => p.t <= t)));
  };

  return (
    <figure>
      <div
        ref={box}
        className="relative touch-pan-y"
        onPointerMove={(event) => move(event.clientX)}
        onPointerLeave={() => setHover(null)}
      >
        <p className="absolute top-0 left-0 font-mono text-xs">
          {usd(shown.price)} <span className="text-muted-foreground">{when(shown.t, true)} ET</span>
        </p>
        <svg
          width="100%"
          height={HEIGHT}
          role="img"
          aria-label={`${of === "feed" ? "Onchain price" : "Token price"} from ${when(first.t)} to ${when(last.t)}: low ${usd(low)}, high ${usd(high)}, latest ${usd(last.price)}`}
          className="block"
        >
          {width > 0 && (
            <>
              <defs>
                <linearGradient id="feed-fill" x1="0" x2="0" y1="0" y2="1">
                  <stop offset="0" stopColor="var(--foreground)" stopOpacity=".16" />
                  <stop offset="1" stopColor="var(--foreground)" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path d={`${line}V${HEIGHT - BOTTOM}H0Z`} fill="url(#feed-fill)" />
              <path d={line} fill="none" stroke="var(--foreground)" strokeWidth="1.5" />
              <path d={`M0 ${HEIGHT - BOTTOM}H${width}`} stroke="var(--border)" />
              {hover !== null && (
                <path
                  d={`M${x(shown.t)} ${TOP - 6}V${HEIGHT - BOTTOM}`}
                  stroke="var(--muted-foreground)"
                  strokeDasharray="3 3"
                />
              )}
              <circle
                cx={Math.min(Math.max(x(shown.t), 4), width - 4)}
                cy={y(shown.price)}
                r="4"
                fill="var(--foreground)"
                stroke="var(--background)"
                strokeWidth="2"
              />
              <g className="fill-muted-foreground font-mono text-[0.6875rem]">
                <text y={HEIGHT - 6}>{when(first.t)}</text>
                <text x={width} y={HEIGHT - 6} textAnchor="end">
                  {when(last.t)}
                </text>
              </g>
            </>
          )}
        </svg>
      </div>
      <figcaption className="mt-2 text-xs text-muted-foreground">
        {of === "feed"
          ? `The last ${points.length} prices the onchain feed recorded on Base.`
          : "The price of one token over the last few days."}
      </figcaption>
    </figure>
  );
}
