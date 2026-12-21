type Rect = { x: number; y: number; w: number; h: number };

/** Squarified treemap. Returns percentages of a box whose width is `aspect` times its height. */
export function treemap(values: number[], aspect: number): Rect[] {
  const scale = aspect / values.reduce((sum, value) => sum + value, 0);
  const out: Rect[] = [];
  let [x, y, w, h] = [0, 0, aspect, 1];
  for (let i = 0; i < values.length; ) {
    const side = Math.min(w, h);
    const row: number[] = [];
    let sum = 0;
    let best = Infinity;
    while (i + row.length < values.length) {
      const area = values[i + row.length] * scale;
      const thick = (sum + area) / side;
      const worst = Math.max(...[...row, area].map((a) => Math.max(a / thick / thick, (thick * thick) / a)));
      if (row.length && worst > best) break;
      best = worst;
      row.push(area);
      sum += area;
    }
    const thick = sum / side;
    let at = 0;
    for (const area of row) {
      const length = area / thick;
      out.push(w >= h ? { x, y: y + at, w: thick, h: length } : { x: x + at, y, w: length, h: thick });
      at += length;
    }
    if (w >= h) [x, w] = [x + thick, w - thick];
    else [y, h] = [y + thick, h - thick];
    i += row.length;
  }
  return out.map((r) => ({ x: (r.x / aspect) * 100, y: r.y * 100, w: (r.w / aspect) * 100, h: r.h * 100 }));
}
