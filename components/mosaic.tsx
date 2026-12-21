"use client";

import { useEffect, useRef } from "react";

import { HALVES } from "@/components/mark";
import { cn } from "@/lib/utils";

export type MosaicLogo = { symbol: string; path: string; size: number };

/*
 * Each letter is one tile. '#' is a square and 'L' a square that carries a company logo.
 * a, b, c and d have one corner rounded off: top right, bottom right, bottom left, top left.
 */
const HERO = {
  left: ["La....", "##.a..", "#L##..", "##b.d.", "#.#L#b"],
  middle: [".da.", "d#Lb"],
  right: ["....dL", "..dL##", ".d#b.#", "..c#L#", "d#L###"],
  phone: ["La...dL", "##a..##", "#b.dL#b", "##L#a##"],
};
const SIDE = {
  steps: ["......d#", "..d#.La.", "...#d##a", ".dL.#b.#", "d#..##L#"],
  shield: [".....dL.", "...d##a.", "..d#L###", "..##.#b#", "...c#L#b"],
  columns: ["....#.#L", "..#.L.#.", "..#a#d##", "dL#.#.#b", "c##b###L"],
  pages: ["....d#a.", "...dL.#a", ".a.#..L#", ".##a.d#.", "d#L##b##"],
  closing: ["....dL.#", "..a..d#.", ".....#L#", ".dL.#b.#", "..c#.L##"],
};

export type MosaicLayout = "hero" | keyof typeof SIDE;

type Tile = {
  column: number;
  /** Counted from the floor up. */
  row: number;
  tone: number;
  phase: number;
  /** 1 rounds one corner off completely, 0 is a square. `turn` is in quarter turns. */
  round: number;
  toRound: number;
  turn: number;
  toTurn: number;
  glow: number;
  /** Seconds the tile stays lit. */
  hold: number;
  logo: number | null;
};

type Coin = { column: number; from: number; step: 1 | -1; at: number; rest: number };

const HOP = 0.62;

/** Which tiles there are, for a box of this size. */
function arrange(layout: MosaicLayout, width: number, height: number, logos: number) {
  const phone = width < 640;
  let columns: number;
  let pitch: number;
  const cells: [column: number, row: number, kind: string][] = [];
  const place = (pattern: string[], at: number) =>
    pattern.forEach((line, i) => [...line].forEach((kind, j) => kind !== "." && cells.push([at + j, pattern.length - 1 - i, kind])));

  if (layout !== "hero") {
    pitch = phone ? width / 7 : 88;
    columns = Math.ceil(width / pitch);
    place(SIDE[layout], columns - 8);
  } else if (phone) {
    columns = 7;
    pitch = width / 7;
    place(HERO.phone, 0);
  } else {
    columns = width < 1024 ? 12 : Math.max(16, 2 * Math.ceil(width / ((0.62 * height) / 5) / 2));
    pitch = width / columns;
    place(HERO.left, 0);
    place(HERO.right, columns - 6);
    if (columns >= 16) place(HERO.middle, columns / 2 - 2);
  }

  let logo = 0;
  const tiles = cells
    .filter(([column, row]) => column >= 0 && row * pitch < height)
    .map(([column, row, kind]): Tile => {
      const corner = "abcd".indexOf(kind);
      const turn = Math.max(0, corner);
      return {
        column,
        row,
        tone: 0.1 + ((column * 37 + row * 53) % 17) / 17,
        phase: (column * 1.7 + row * 2.9) % 6.28,
        round: corner < 0 ? 0 : 1,
        toRound: corner < 0 ? 0 : 1,
        turn,
        toTurn: turn,
        glow: 0,
        hold: 0,
        logo: kind === "L" && logos ? logo++ % logos : null,
      };
    });
  return { tiles, columns, pitch, phone };
}

/**
 * Flat tiles that turn, change shape and light up, some with the logo of a much traded
 * Tokenized Stock. Coins with the Quaestor logo hop over them and light up where they land.
 */
export function Mosaic({
  layout,
  logos,
  label,
  className,
}: {
  layout: MosaicLayout;
  logos: MosaicLogo[];
  label?: string;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d")!;
    const shapes = logos.map((logo) => ({ path: new Path2D(logo.path), size: logo.size }));
    const halves = HALVES.map((half) => new Path2D(half));
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let { tiles, columns, pitch, phone } = arrange(layout, 1, 1, 0);
    let coins: Coin[] = [];
    let [width, height] = [0, 0];
    let frame = 0;
    let visible = false;
    let last = 0;
    let time = 0;
    let nextChange = 0.6;
    let nextLogo = 0.9;
    let lit = 0;

    const top = (column: number) =>
      tiles.reduce((high, tile) => (tile.column === column ? Math.max(high, tile.row + 1) : high), 0);
    const topTile = (column: number) =>
      tiles.filter((tile) => tile.column === column).sort((a, b) => b.row - a.row)[0];

    const build = () => {
      const box = canvas.getBoundingClientRect();
      if (!box.width || !box.height) return;
      const scale = Math.min(2, window.devicePixelRatio || 1);
      [width, height] = [box.width, box.height];
      canvas.width = Math.round(width * scale);
      canvas.height = Math.round(height * scale);
      ctx.setTransform(scale, 0, 0, scale, 0, 0);
      ({ tiles, columns, pitch, phone } = arrange(layout, width, height, shapes.length));
      const starts = layout === "hero" && !phone ? [2, columns - 5] : [columns - 4];
      coins = starts.map((column, i) => ({
        column,
        from: column,
        step: i ? -1 : 1,
        at: 1,
        rest: 0.8 + i * 0.5,
      }));
      draw();
    };

    const hop = (coin: Coin) => {
      const open = (column: number) =>
        column >= 0 &&
        column < columns &&
        (top(column) + 0.75) * pitch < height &&
        Math.abs(top(column) - top(coin.column)) <= 2 &&
        !coins.some((other) => other !== coin && other.column === column);
      if (!open(coin.column + coin.step)) coin.step = coin.step === 1 ? -1 : 1;
      coin.from = coin.column;
      if (open(coin.column + coin.step)) coin.column += coin.step;
      coin.at = 0;
    };

    const advance = (dt: number) => {
      time += dt;
      if (time > nextChange) {
        nextChange = time + 0.45;
        const plain = tiles.filter((tile) => tile.logo === null);
        const tile = plain[Math.floor(Math.random() * plain.length)];
        if (tile?.toRound === 1) {
          if (Math.random() < 0.25) tile.toRound = 0;
          else tile.toTurn += 1;
        } else if (tile && Math.random() < 0.6) {
          tile.toRound = 1;
        }
      }
      if (time > nextLogo) {
        nextLogo = time + 1.9;
        const marked = tiles.filter((tile) => tile.logo !== null);
        if (marked.length) marked[(lit += 3) % marked.length].hold = 2.4;
      }
      const near = 1 - Math.exp(-dt * 6);
      for (const tile of tiles) {
        tile.round += (tile.toRound - tile.round) * near;
        tile.turn += (tile.toTurn - tile.turn) * near;
        tile.hold -= dt;
        tile.glow += ((tile.hold > 0 ? 1 : 0) - tile.glow) * (1 - Math.exp(-dt * (tile.hold > 0 ? 9 : 1.6)));
      }
      for (const coin of coins) {
        if (coin.at < 1) {
          coin.at = Math.min(1, coin.at + dt / HOP);
          if (coin.at === 1) {
            coin.rest = 0.5 + Math.random() * 0.9;
            const tile = topTile(coin.column);
            if (tile) {
              tile.hold = 0.35;
              tile.toRound = 0;
            }
          }
        } else if ((coin.rest -= dt) < 0) hop(coin);
      }
    };

    const grey = (value: number) => {
      const v = Math.round(255 * Math.min(1, Math.max(0, value)));
      return `rgb(${v} ${v} ${v})`;
    };

    const mark = (index: number, side: number, colour: string) => {
      const { path, size } = shapes[index];
      const scale = (side * size) / 1.2 / 24;
      ctx.scale(scale, scale);
      ctx.translate(-12, -12);
      ctx.fillStyle = colour;
      ctx.fill(path);
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      const side = pitch * 0.93;
      for (const tile of tiles) {
        // Tiles come up from the floor, one column after the other.
        const shown = still ? 1 : Math.min(1, Math.max(0, (time - tile.column * 0.035 - tile.row * 0.07) / 0.5));
        if (!shown) continue;
        const rest = 0.07 + 0.13 * (tile.tone % 1) + 0.025 * Math.sin(time * 0.9 + tile.phase);
        ctx.save();
        ctx.translate((tile.column + 0.5) * pitch, height - (tile.row + 0.5) * pitch);
        ctx.globalAlpha = shown;
        ctx.save();
        ctx.rotate((tile.turn * Math.PI) / 2);
        ctx.beginPath();
        ctx.roundRect(-side / 2, -side / 2, side, side, [0, side * tile.round, 0, 0]);
        ctx.fillStyle = grey(rest + (0.95 - rest) * tile.glow);
        ctx.fill();
        ctx.restore();
        if (tile.logo !== null) mark(tile.logo, side * 0.44, grey(0.78 - 0.76 * tile.glow));
        ctx.restore();
      }
      for (const coin of coins) {
        if (time < 1 && !still) break;
        const r = pitch * 0.29;
        const t = coin.at;
        const [y0, y1] = [top(coin.from) * pitch, top(coin.column) * pitch];
        const up = y0 + (y1 - y0) * t + 4 * (pitch * 0.5 + Math.max(0, y1 - y0) * 0.3) * t * (1 - t);
        const landed = t === 1 ? Math.min(1, Math.max(0, coin.rest - 0.4) * 2) * 0.1 : 0;
        ctx.save();
        ctx.translate((coin.from + (coin.column - coin.from) * t + 0.5) * pitch, height - up - r * (1 - landed) - 2);
        // The coin turns over in the air.
        ctx.scale(Math.max(0.04, Math.abs(Math.cos(t * Math.PI))) * (1 + landed), 1 - landed);
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, 2 * Math.PI);
        ctx.fillStyle = grey(0.95);
        ctx.fill();
        // The logo is drawn in a 64 by 64 square, with its middle at 32.
        const scale = (r * 1.5) / 62;
        ctx.scale(scale, scale);
        ctx.translate(-32, -32);
        ctx.fillStyle = grey(0.03);
        for (const half of halves) ctx.fill(half);
        ctx.restore();
      }
    };

    const loop = (now: number) => {
      advance(Math.min(0.05, (now - last) / 1000));
      last = now;
      draw();
      frame = requestAnimationFrame(loop);
    };
    const play = () => {
      cancelAnimationFrame(frame);
      if (still || !visible) return;
      last = performance.now();
      frame = requestAnimationFrame(loop);
    };

    const point = (event: PointerEvent) => {
      if (!visible || still || event.pointerType !== "mouse") return;
      const box = canvas.getBoundingClientRect();
      const column = Math.floor((event.clientX - box.left) / pitch);
      const row = Math.floor((box.bottom - event.clientY) / pitch);
      const tile = tiles.find((t) => t.column === column && t.row === row);
      if (tile) tile.hold = Math.max(tile.hold, 0.12);
    };

    const sized = new ResizeObserver(build);
    sized.observe(canvas);
    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      play();
    });
    seen.observe(canvas);
    window.addEventListener("pointermove", point, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      sized.disconnect();
      seen.disconnect();
      window.removeEventListener("pointermove", point);
    };
  }, [layout, logos]);

  return (
    <canvas
      ref={ref}
      {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}
      className={cn("pointer-events-none absolute -z-10", className)}
    />
  );
}
