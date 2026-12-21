import { HALVES } from "@/components/mark";

/** Small line drawings seen from a corner. Everything is a flat vector; only dashes, light and height move. */
type Point = readonly [x: number, y: number];

const flat = (x: number, y: number, z = 0): Point => [(x - y) * 0.866, (x + y) * 0.5 - z];
const path = (points: Point[], close = true) =>
  `M${points.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join("L")}${close ? "Z" : ""}`;

/** The third corner is the one nearest to the viewer. */
const box = (x: number, y: number, w: number, d = w): Point[] => [[x, y], [x + w, y], [x + w, y + d], [x, y + d]];

const arc = (cx: number, cy: number, r: number, from: number, to: number, steps: number): Point[] =>
  Array.from({ length: steps + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / steps) * Math.PI) / 180;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
const disc = (x: number, y: number, r: number) => arc(x, y, r, 0, 350, 35);
/** A quarter of a disc in a square cell; `corner` says which corner of the cell is its centre. */
const quarter = (x: number, y: number, s: number, corner: 0 | 1 | 2 | 3): Point[] => {
  const [cx, cy] = [[x, y], [x + s, y], [x + s, y + s], [x, y + s]][corner];
  return [[cx, cy], ...arc(cx, cy, s, corner * 90, corner * 90 + 90, 9)];
};

function hull(points: Point[]): Point[] {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (list: Point[]) => {
    const out: Point[] = [];
    for (const p of list) {
      while (out.length > 1) {
        const [a, b] = out.slice(-2);
        if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) > 0) break;
        out.pop();
      }
      out.push(p);
    }
    return out.slice(0, -1);
  };
  return [...half(sorted), ...half(sorted.reverse())];
}

type Kind = "plain" | "raised" | "lit" | "ghost";
const INK: Record<Kind, { side: string; top: string; edge: string }> = {
  plain: { side: "#0b0b0b", top: "#121212", edge: "#4a4a4a" },
  raised: { side: "#161616", top: "#262626", edge: "#6a6a6a" },
  lit: { side: "#8d8d8d", top: "#f2f2f2", edge: "#f2f2f2" },
  ghost: { side: "none", top: "none", edge: "#6a6a6a" },
};

/** Any convex shape on the floor, pulled up by `h`. */
function Solid({ at, z = 0, h, kind = "plain", pulse }: { at: Point[]; z?: number; h: number; kind?: Kind; pulse?: number }) {
  const ink = INK[kind];
  const roof = at.map(([x, y]) => flat(x, y, z + h));
  const floor = at.map(([x, y]) => flat(x, y, z));
  return (
    <g strokeLinejoin="round" strokeDasharray={kind === "ghost" ? "3 4" : undefined}>
      <path d={path(hull([...roof, ...floor]))} fill={ink.side} stroke={ink.edge} />
      {at.length === 4 && h > 2 && <path d={path([roof[2], floor[2]], false)} stroke={ink.edge} />}
      <path d={path(roof)} fill={ink.top} stroke={ink.edge} />
      {pulse !== undefined && (
        <path d={path(roof)} fill="#f2f2f2" className="iso-pulse" style={{ animationDelay: `${pulse}s` }} />
      )}
    </g>
  );
}

function Wire({ points, z = 0 }: { points: Point[]; z?: number }) {
  return (
    <path
      d={path(points.map(([x, y]) => flat(x, y, z)), false)}
      className="iso-wire"
      fill="none"
      stroke="#bdbdbd"
      strokeDasharray="3 5"
    />
  );
}

function Floor({ from, to, step = 40 }: { from: Point; to: Point; step?: number }) {
  const lines: string[] = [];
  for (let x = from[0]; x <= to[0]; x += step) lines.push(path([flat(x, from[1]), flat(x, to[1])], false));
  for (let y = from[1]; y <= to[1]; y += step) lines.push(path([flat(from[0], y), flat(to[0], y)], false));
  return <path d={lines.join("")} stroke="#191919" />;
}

function Bob({ delay = 0, children }: { delay?: number; children: React.ReactNode }) {
  return (
    <g className="iso-bob" style={{ animationDelay: `${delay}s` }}>
      {children}
    </g>
  );
}

function Drawing({ view, className, children }: { view: string; className?: string; children: React.ReactNode }) {
  return (
    <svg viewBox={view} fill="none" aria-hidden className={className}>
      {children}
    </svg>
  );
}

type CoinProps = { x?: number; y?: number; z: number; r: number; h: number; kind?: "lit" | "raised" };

/** A coin with the logo on its face. `x` and `y` are its centre. */
function Coin({ x = 0, y = 0, z, r, h, kind = "lit" }: CoinProps) {
  const [left, top] = flat(x, y, z + h);
  return (
    <>
      <Solid at={disc(x, y, r)} z={z} h={h} kind={kind} />
      <g
        transform={`matrix(.866 .5 -.866 .5 ${left.toFixed(1)} ${top.toFixed(1)}) rotate(-45) scale(${(r * 1.5) / 64}) translate(-32 -32)`}
        fill={kind === "lit" ? "#0b0b0b" : "#a6a6a6"}
      >
        {HALVES.map((half) => (
          <path key={half} d={half} />
        ))}
      </g>
    </>
  );
}

/** The same coin, floating. */
function LogoCoin({ delay, ...coin }: CoinProps & { delay?: number }) {
  return (
    <Bob delay={delay}>
      <Coin {...coin} />
    </Bob>
  );
}

/** Lines of writing on top of a slab. */
function Writing({ x, y, z, widths, gap = 14 }: { x: number; y: number; z: number; widths: number[]; gap?: number }) {
  return widths.map((w, i) => (
    <path
      key={i}
      d={path(box(x, y + i * gap, w, 5).map(([a, b]) => flat(a, b, z)))}
      fill="#f2f2f2"
      className="iso-pulse-soft"
      style={{ animationDelay: `${i * 0.5}s` }}
    />
  ));
}

/** Four sources on the left, the agent in the middle, the answer on the right. */
export function ReadingDrawing({ className }: { className?: string }) {
  return (
    <Drawing view="-262 -62 590 372" className={className}>
      <Floor from={[-40, -40]} to={[440, 320]} />
      {[0, 1, 2, 3].map((i) => (
        <Wire key={i} points={[[56, 28 + i * 72], [104, 28 + i * 72], [104, 136], [160, 136]]} />
      ))}
      <Wire points={[[270, 136], [336, 136]]} />

      <Solid at={box(0, 0, 56)} h={8} />
      {[18, 34, 26].map((h, i) => (
        <Solid key={i} at={box(8 + i * 14, 18, 11, 20)} z={8} h={h} kind="raised" pulse={i === 1 ? 0 : undefined} />
      ))}

      <Solid at={box(0, 72, 56)} h={8} />
      <Solid at={quarter(7, 79, 20, 2)} z={8} h={6} kind="raised" />
      <Solid at={quarter(29, 79, 20, 3)} z={8} h={6} kind="raised" pulse={0.8} />
      <Solid at={quarter(7, 101, 20, 1)} z={8} h={6} kind="raised" />
      <Solid at={quarter(29, 101, 20, 0)} z={8} h={6} kind="raised" />

      <Solid at={box(0, 144, 56)} h={8} />
      <Solid at={box(14, 158, 28)} z={8} h={26} kind="raised" pulse={1.6} />

      <Solid at={box(0, 216, 56)} h={8} />
      {[0, 1].map((i) => (
        <Solid key={i} at={disc(28, 244, 17)} z={8 + i * 9} h={7} kind="raised" />
      ))}
      <Coin x={28} y={244} z={26} r={17} h={7} />

      <Solid at={box(160, 80, 110)} h={12} />
      <Solid at={disc(212, 132, 38)} z={12} h={10} kind="raised" />
      <Solid at={disc(212, 132, 17)} z={22} h={0.1} />
      <Solid at={box(228, 148, 30)} z={12} h={16} kind="lit" />

      <Bob>
        <Solid at={box(336, 84, 84, 104)} z={6} h={7} />
        <Writing x={347} y={98} z={13} widths={[56, 62, 40, 60, 26]} gap={16} />
      </Bob>
    </Drawing>
  );
}

/** The chain at the bottom, the figures in the middle with one missing, the answer on top. */
export function LayersDrawing({ className }: { className?: string }) {
  const corners: Point[] = [[0, 160], [160, 160], [160, 0]];
  return (
    <Drawing view="-200 -178 400 368" className={className}>
      <Floor from={[-60, -60]} to={[220, 220]} />
      <Solid at={box(0, 0, 160)} h={8} />
      {Array.from({ length: 16 }, (_, i) => [i % 4, Math.floor(i / 4)]).map(([c, r], i) => (
        <Solid key={i} at={box(10 + c * 36, 10 + r * 36, 32)} z={8} h={5} kind="raised" pulse={i % 5 === 0 ? i * 0.4 : undefined} />
      ))}
      {corners.map(([x, y]) => (
        <path key={`${x}${y}`} d={path([flat(x, y, 8), flat(x, y, 156)], false)} className="iso-wire" stroke="#6a6a6a" strokeDasharray="3 5" />
      ))}
      <Bob>
        <Solid at={box(0, 0, 160)} z={72} h={8} />
        <Solid at={quarter(12, 12, 64, 2)} z={80} h={7} kind="raised" />
        <Solid at={box(84, 12, 64)} z={80} h={7} kind="lit" />
        <Solid at={box(12, 84, 64)} z={80} h={7} kind="ghost" />
        <Solid at={quarter(84, 84, 64, 0)} z={80} h={7} kind="raised" />
      </Bob>
      <Bob delay={-1.6}>
        <Solid at={box(0, 0, 160)} z={148} h={8} />
        <Writing x={18} y={22} z={156} widths={[110, 124, 92, 118, 54]} gap={25} />
      </Bob>
    </Drawing>
  );
}

const SMALL = "-128 -66 256 190";

export function QuotesDrawing({ className }: { className?: string }) {
  const bars = [[26, 44, 34, 58], [16, 30, 48, 38], [10, 20, 28, 24]];
  return (
    <Drawing view={SMALL} className={className}>
      <Floor from={[-20, -20]} to={[140, 140]} step={20} />
      <Solid at={box(0, 0, 120)} h={8} />
      {bars.map((row, r) =>
        row.map((h, c) => (
          <Solid key={`${r}${c}`} at={box(10 + c * 26, 14 + r * 34, 20, 24)} z={8} h={h} kind="raised" pulse={(c * 3 + r) % 4 === 1 ? c * 0.7 + r * 0.4 : undefined} />
        )),
      )}
    </Drawing>
  );
}

export function FeedDrawing({ className }: { className?: string }) {
  return (
    <Drawing view={SMALL} className={className}>
      <Floor from={[-60, -20]} to={[180, 140]} step={20} />
      <Wire points={[[8, 92], [8, 120], [48, 120], [48, 35], [70, 35]]} />
      <Solid at={box(-32, 38, 64)} h={8} />
      {[0, 1].map((i) => (
        <Bob key={i} delay={i * -0.7}>
          <Solid at={disc(0, 70, 22)} z={10 + i * 15} h={8} kind="raised" />
        </Bob>
      ))}
      <LogoCoin y={70} z={40} r={22} h={8} delay={-1.4} />
      <Solid at={box(64, 0, 70)} h={8} />
      <Solid at={quarter(72, 8, 25, 2)} z={8} h={7} kind="raised" />
      <Solid at={box(101, 8, 25)} z={8} h={7} kind="raised" pulse={0.4} />
      <Solid at={box(72, 37, 25)} z={8} h={7} kind="raised" pulse={1.7} />
      <Solid at={quarter(101, 37, 25, 0)} z={8} h={7} kind="raised" />
    </Drawing>
  );
}

export function SplitDrawing({ className }: { className?: string }) {
  return (
    <Drawing view={SMALL} className={className}>
      <Floor from={[-60, -20]} to={[180, 140]} step={20} />
      <Wire points={[[34, 70], [70, 70], [70, 20], [96, 20]]} />
      <Wire points={[[34, 70], [70, 70], [70, 106], [86, 106]]} />
      <Solid at={disc(0, 70, 36)} h={14} kind="raised" />
      <Solid at={disc(0, 70, 24)} z={14} h={0.1} />
      <LogoCoin x={116} y={13} z={4} r={25} h={12} />
      <LogoCoin x={112} y={106} z={4} r={25} h={12} delay={-1.6} />
    </Drawing>
  );
}

export function WalletDrawing({ className }: { className?: string }) {
  return (
    <Drawing view={SMALL} className={className}>
      <Floor from={[-20, -20]} to={[140, 140]} step={20} />
      <Solid at={box(0, 0, 120)} h={8} />
      {([[34, 34, 4], [84, 36, 2], [36, 84, 3], [86, 86, 1]] as const).map(([x, y, n]) =>
        Array.from({ length: n }, (_, i) =>
          i === n - 1 ? (
            <Coin key={`${x}${y}${i}`} x={x} y={y} z={8 + i * 8} r={16} h={6} kind={n === 2 ? "raised" : "lit"} />
          ) : (
            <Solid key={`${x}${y}${i}`} at={disc(x, y, 16)} z={8 + i * 8} h={6} kind="raised" />
          ),
        ),
      )}
      <Solid at={box(6, 6, 108)} z={8} h={50} kind="ghost" />
    </Drawing>
  );
}

/** The project's coin in the middle, what it opens up on the four plates around it. */
export function CoinDrawing({ className }: { className?: string }) {
  return (
    <Drawing view="-300 -196 600 384" className={className}>
      <Floor from={[-200, -200]} to={[200, 200]} />
      <Wire points={[[-78, 0], [-118, 0]]} />
      <Wire points={[[0, -78], [0, -118]]} />

      <Solid at={box(-184, -33, 66)} h={8} />
      <Writing x={-174} y={-22} z={8} widths={[46, 34, 42, 20]} />

      <Solid at={box(-33, -184, 66)} h={8} />
      {[16, 28, 42].map((h, i) => (
        <Solid key={h} at={box(-25 + i * 18, -164, 13, 26)} z={8} h={h} kind={i === 2 ? "lit" : "raised"} pulse={i === 1 ? 1.1 : undefined} />
      ))}

      <Solid at={box(-78, -78, 156)} h={8} />
      {[0, 1, 2, 3].map((i) => (
        <Solid key={i} at={disc(0, 0, 64)} z={8 + i * 14} h={11} kind="raised" />
      ))}
      <LogoCoin z={62} r={64} h={12} />

      <Wire points={[[78, 0], [118, 0]]} />
      <Wire points={[[0, 78], [0, 118]]} />

      <Solid at={box(118, -33, 66)} h={8} />
      {Array.from({ length: 9 }, (_, i) => (
        <Solid key={i} at={box(124 + (i % 3) * 19, -27 + Math.floor(i / 3) * 19, 16)} z={8} h={6} kind="raised" pulse={i % 2 ? undefined : i * 0.4} />
      ))}

      <Solid at={box(-33, 118, 66)} h={8} />
      <Bob delay={-1.3}>
        <Solid at={box(-24, 127, 48)} z={22} h={5} kind="raised" />
        <Writing x={-17} y={134} z={27} widths={[34, 26, 30]} gap={13} />
      </Bob>
    </Drawing>
  );
}

/** Four steps up: the question, the figures, the agent, the answer. */
export function StairsDrawing({ className }: { className?: string }) {
  const rise = [12, 56, 100, 144];
  return (
    <Drawing view="-122 -232 764 378" className={className}>
      <Floor from={[-80, -400]} to={[400, 120]} />
      {rise.map((h, i) => (
        <Solid key={h} at={box(i * 100, i * -100, 92)} h={h} />
      ))}

      <Bob>
        <Solid at={box(12, 12, 68)} z={26} h={6} kind="raised" />
        <Writing x={22} y={24} z={32} widths={[46, 34, 22]} gap={17} />
      </Bob>

      {[18, 32, 24].map((h, i) => (
        <Solid key={h} at={box(110 + i * 14, -86, 11, 24)} z={56} h={h} kind="raised" pulse={i === 1 ? 0.4 : undefined} />
      ))}
      {[0, 1].map((i) => (
        <Solid key={i} at={disc(171, -74, 12)} z={56 + i * 8} h={6} kind="raised" />
      ))}
      <Coin x={171} y={-74} z={72} r={12} h={6} />
      <Solid at={box(110, -46, 32)} z={56} h={8} kind="lit" />
      <Solid at={box(152, -46, 32)} z={56} h={12} kind="ghost" />

      <Solid at={disc(246, -154, 36)} z={100} h={9} kind="raised" />
      <LogoCoin x={246} y={-154} z={113} r={36} h={9} />

      <Bob delay={-1.3}>
        <Solid at={box(308, -292, 76)} z={160} h={6} kind="raised" />
        <Writing x={318} y={-282} z={166} widths={[54, 44, 56, 26]} gap={15} />
      </Bob>
    </Drawing>
  );
}

/** One token comes up out of the list. */
export function FindDrawing({ className }: { className?: string }) {
  return (
    <Drawing view={SMALL} className={className}>
      <Floor from={[-20, -20]} to={[140, 140]} step={20} />
      <Solid at={box(0, 0, 120)} h={8} />
      {Array.from({ length: 16 }, (_, i) => (
        <Solid
          key={i}
          at={box(8 + (i % 4) * 27, 8 + Math.floor(i / 4) * 27, 23)}
          z={8}
          h={6}
          kind={i === 6 ? "ghost" : "raised"}
          pulse={i === 3 || i === 8 || i === 15 ? i * 0.2 : undefined}
        />
      ))}
      {([[62, 58], [85, 58], [85, 35]] as const).map(([x, y]) => (
        <path key={`${x}${y}`} d={path([flat(x, y, 14), flat(x, y, 46)], false)} className="iso-wire" stroke="#bdbdbd" strokeDasharray="3 5" />
      ))}
      <Bob>
        <Solid at={box(62, 35, 23)} z={46} h={12} kind="lit" />
      </Bob>
    </Drawing>
  );
}

/** Figures of every kind on one plate, and the place of one that was not read. */
export function GatherDrawing({ className }: { className?: string }) {
  return (
    <Drawing view={SMALL} className={className}>
      <Floor from={[-20, -20]} to={[140, 140]} step={20} />
      <Solid at={box(0, 0, 120)} h={8} />
      {[22, 40, 30].map((h, i) => (
        <Solid key={h} at={box(9 + i * 16, 12, 13, 38)} z={8} h={h} kind={i === 1 ? "lit" : "raised"} pulse={i === 2 ? 0.6 : undefined} />
      ))}
      {[0, 1, 2].map((i) => (
        <Solid key={i} at={disc(89, 32, 19)} z={8 + i * 8} h={6} kind="raised" />
      ))}
      <Coin x={89} y={32} z={32} r={19} h={6} />
      <Solid at={box(10, 68, 44)} z={8} h={10} kind="raised" />
      <Solid at={box(18, 76, 28)} z={18} h={10} kind="raised" pulse={2.4} />
      <Bob>
        <Solid at={box(68, 68, 42)} z={10} h={20} kind="ghost" />
      </Bob>
    </Drawing>
  );
}

/** The agent on the left, what it writes on the right. */
export function WriteDrawing({ className }: { className?: string }) {
  return (
    <Drawing view={SMALL} className={className}>
      <Floor from={[-60, -20]} to={[180, 140]} step={20} />
      <Wire points={[[32, 74], [54, 74], [54, 18], [70, 18]]} />
      <Solid at={box(-32, 42, 64)} h={8} />
      <Solid at={disc(0, 74, 27)} z={8} h={8} kind="raised" />
      <LogoCoin y={74} z={20} r={27} h={9} />
      <Solid at={box(68, -14, 64)} h={6} />
      <Bob delay={-1.3}>
        <Solid at={box(68, -14, 64)} z={22} h={6} kind="raised" />
        <Writing x={77} y={-5} z={28} widths={[46, 36, 46, 22]} gap={13} />
      </Bob>
    </Drawing>
  );
}

/** The answer and its figures, side by side. */
export function CheckDrawing({ className }: { className?: string }) {
  return (
    <Drawing view={SMALL} className={className}>
      <Floor from={[-20, -20]} to={[140, 140]} step={20} />
      <Solid at={box(0, 0, 120)} h={8} />
      <Bob>
        <Solid at={box(3, 3, 54, 114)} z={28} h={6} kind="raised" />
        <Writing x={11} y={14} z={34} widths={[36, 28, 38, 24, 34, 16]} gap={17} />
      </Bob>
      <Bob delay={-1.3}>
        <Solid at={box(64, 3, 53, 114)} z={28} h={6} />
        {Array.from({ length: 8 }, (_, i) => (
          <Solid
            key={i}
            at={box(69 + (i % 2) * 23, 9 + Math.floor(i / 2) * 26.5, 19, 22)}
            z={34}
            h={6}
            kind={i === 3 ? "lit" : "raised"}
            pulse={i === 0 || i === 6 ? 0.5 + i * 0.2 : undefined}
          />
        ))}
      </Bob>
    </Drawing>
  );
}

/** A stack of questions with the newest on top. */
export function QuestionsDrawing({ className }: { className?: string }) {
  return (
    <Drawing view={SMALL} className={className}>
      <Floor from={[-20, -20]} to={[140, 140]} step={20} />
      <Solid at={box(0, 0, 120)} h={7} />
      <Bob delay={-0.6}>
        <Solid at={box(0, 0, 120)} z={22} h={7} />
      </Bob>
      <Bob>
        <Solid at={box(0, 0, 120)} z={44} h={7} kind="raised" />
        <Writing x={16} y={18} z={51} widths={[86, 64, 78, 40]} gap={23} />
      </Bob>
    </Drawing>
  );
}

/** Six tokens that fit today, and the room for more. */
export function RoomDrawing({ className }: { className?: string }) {
  return (
    <Drawing view={SMALL} className={className}>
      <Floor from={[-20, -20]} to={[140, 140]} step={20} />
      <Solid at={box(0, 0, 120)} h={8} />
      {Array.from({ length: 12 }, (_, i) => {
        const at = box(9 + (i % 3) * 36, 8 + Math.floor(i / 3) * 27, 30, 22);
        return i < 6 ? (
          <Solid key={i} at={at} z={8} h={16} kind={i === 4 ? "lit" : "raised"} pulse={i % 3 === 0 ? i * 0.5 : undefined} />
        ) : (
          <Bob key={i} delay={i * -0.5}>
            <Solid at={at} z={10} h={16} kind="ghost" />
          </Bob>
        );
      })}
    </Drawing>
  );
}

/** One bar goes through the line. */
export function AlertDrawing({ className }: { className?: string }) {
  return (
    <Drawing view={SMALL} className={className}>
      <Floor from={[-20, -20]} to={[140, 140]} step={20} />
      <Solid at={box(0, 0, 120)} h={8} />
      {[22, 30, 18, 62, 26].map((h, i) => (
        <Solid key={i} at={box(8 + i * 21.5, 44, 16, 32)} z={8} h={h} kind={h > 40 ? "lit" : "raised"} pulse={i === 1 ? 0.5 : undefined} />
      ))}
      <Bob>
        <Solid at={box(0, 20, 120, 80)} z={46} h={0.1} kind="ghost" />
      </Bob>
    </Drawing>
  );
}

/** A page of writing over the coins in a wallet. */
export function BriefDrawing({ className }: { className?: string }) {
  return (
    <Drawing view={SMALL} className={className}>
      <Floor from={[-20, -20]} to={[140, 140]} step={20} />
      <Solid at={box(0, 0, 120)} h={8} />
      {([[96, 24, 2], [24, 96, 3], [96, 96, 2]] as const).map(([x, y, n]) =>
        Array.from({ length: n }, (_, i) =>
          i === n - 1 ? (
            <Coin key={`${x}${y}${i}`} x={x} y={y} z={8 + i * 8} r={15} h={6} />
          ) : (
            <Solid key={`${x}${y}${i}`} at={disc(x, y, 15)} z={8 + i * 8} h={6} kind="raised" />
          ),
        ),
      )}
      <Bob>
        <Solid at={box(6, 6, 84)} z={48} h={6} kind="raised" />
        <Writing x={17} y={18} z={54} widths={[60, 44, 56, 28]} gap={16} />
      </Bob>
    </Drawing>
  );
}
