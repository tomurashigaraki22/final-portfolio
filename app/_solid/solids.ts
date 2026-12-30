import earcut from "earcut";
import { outlines, type Point } from "./path";

/** Position, normal, and how much of the edge colour to use: seven numbers a point. */
export type Solid = { v: Float32Array; i: Uint32Array };
type Cut = { depth: number; bevel: number; /** Thicken thin strokes. */ grow?: number; steps?: number; /** Rounded on both faces, for things that spin. */ both?: boolean; z?: number };

const area = (p: Point[]) => p.reduce((s, [x, y], i) => { const [a, b] = p[(i + 1) % p.length]; return s + x * b - a * y; }, 0) / 2;
const inside = ([x, y]: Point, p: Point[]) => {
  let on = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const [ax, ay] = p[i], [bx, by] = p[j];
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) on = !on;
  }
  return on;
};

/** Cut a flat outline out of a thick sheet and round off its edges. */
export function cut(d: string, { depth, bevel, grow = 0, steps, both, z = 0 }: Cut): Solid {
  const raw = outlines(d, steps);
  const level = raw.map((p, i) => raw.filter((q, j) => j !== i && inside(p[0], q)).length);
  const v: number[] = [], ix: number[] = [];
  const front: { rows: number[][]; at: Point[][]; hole: boolean }[] = [];
  const ROUND = 5;

  raw.forEach((p, c) => {
    const hole = level[c] % 2 === 1;
    if (area(p) > 0 === hole) p.reverse();
    // Points with their outward direction; sharp corners are doubled so they stay sharp.
    const pts: { x: number; y: number; nx: number; ny: number; mx: number; my: number }[] = [];
    const n = p.length;
    const out = (a: Point, b: Point): Point => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / l, -(b[0] - a[0]) / l]; };
    for (let i = 0; i < n; i++) {
      const a = out(p[(i + n - 1) % n], p[i]), b = out(p[i], p[(i + 1) % n]);
      const dot = a[0] * b[0] + a[1] * b[1];
      const k = 1 / Math.max(0.34, 1 + dot);
      const m = { x: p[i][0], y: p[i][1], mx: (a[0] + b[0]) * k, my: (a[1] + b[1]) * k };
      if (dot < 0.8) pts.push({ ...m, nx: a[0], ny: a[1] }, { ...m, nx: b[0], ny: b[1] });
      else { const l = Math.hypot(a[0] + b[0], a[1] + b[1]); pts.push({ ...m, nx: (a[0] + b[0]) / l, ny: (a[1] + b[1]) / l }); }
    }
    const rings: { off: number; z: number; side: number; up: number; e: number }[] = [];
    const add = (s: number) => {
      for (let j = 0; j <= ROUND; j++) {
        const q = (j / ROUND) * Math.PI * 0.5;
        rings.push({ off: bevel * (1 - Math.cos(q)), z: s > 0 ? depth - bevel + bevel * Math.sin(q) : bevel - bevel * Math.sin(q), side: Math.cos(q), up: Math.sin(q) * s, e: j === 0 ? 1 : j === 1 ? 0.35 : 0 });
      }
    };
    if (both) { add(-1); rings.reverse(); } else rings.push({ off: 0, z: 0, side: 1, up: 0, e: 1 });
    add(1);
    const rows = rings.map((r) => pts.map((q) => {
      v.push(q.x + q.mx * (grow - r.off), q.y + q.my * (grow - r.off), z + r.z, q.nx * r.side, q.ny * r.side, r.up, r.e);
      return v.length / 7 - 1;
    }));
    for (let r = 0; r + 1 < rows.length; r++) for (let i = 0; i < pts.length; i++) {
      const j = (i + 1) % pts.length;
      ix.push(rows[r][i], rows[r][j], rows[r + 1][i], rows[r + 1][i], rows[r][j], rows[r + 1][j]);
    }
    const flat = (off: number) => pts.map((q): Point => [q.x + q.mx * (grow - off), q.y + q.my * (grow - off)]);
    front.push({ rows, at: [flat(bevel), flat(both ? bevel : 0)], hole });
  });

  // The two flat faces.
  front.forEach((f, c) => {
    if (f.hole) return;
    const holes = front.filter((h, j) => h.hole && level[j] === level[c] + 1 && inside(raw[j][0], raw[c]));
    [0, 1].forEach((back) => {
      const xy: number[] = [], starts: number[] = [], id: number[] = [];
      [f, ...holes].forEach((q, j) => {
        if (j) starts.push(xy.length / 2);
        q.at[back].forEach(([x, y]) => {
          xy.push(x, y);
          v.push(x, y, z + (back ? 0 : depth), 0, 0, back ? -1 : 1, 0);
          id.push(v.length / 7 - 1);
        });
      });
      earcut(xy, starts).forEach((i) => ix.push(id[i]));
    });
  });
  return { v: new Float32Array(v), i: new Uint32Array(ix) };
}

/** One chain link: a round bar bent into a stadium, lying along x. */
export function link(long: number, wide: number, r: number): Solid {
  const U = 96, W = 22, v: number[] = [], ix: number[] = [];
  const s = long - wide, per = 4 * s + Math.PI * 2 * wide;
  for (let i = 0; i <= U; i++) {
    let d = (i / U) * per, x: number, y: number, nx: number, ny: number;
    if (d < 2 * s) { x = -s + d; y = wide; nx = 0; ny = 1; }
    else if ((d -= 2 * s) < Math.PI * wide) { const q = Math.PI / 2 - d / wide; nx = Math.cos(q); ny = Math.sin(q); x = s + nx * wide; y = ny * wide; }
    else if ((d -= Math.PI * wide) < 2 * s) { x = s - d; y = -wide; nx = 0; ny = -1; }
    else { d -= 2 * s; const q = -Math.PI / 2 - d / wide; nx = Math.cos(q); ny = Math.sin(q); x = -s + nx * wide; y = ny * wide; }
    for (let j = 0; j <= W; j++) {
      const a = (j / W) * Math.PI * 2, c = Math.cos(a), z = Math.sin(a);
      v.push(x + nx * c * r, y + ny * c * r, z * r, nx * c, ny * c, z, 0);
      if (i < U && j < W) { const k = i * (W + 1) + j; ix.push(k, k + 1, k + W + 1, k + W + 1, k + 1, k + W + 2); }
    }
  }
  return { v: new Float32Array(v), i: new Uint32Array(ix) };
}

/** A rounded rectangle, centred on 0,0. */
export const slab = (w: number, h: number, r: number) =>
  `M${-w / 2 + r} ${-h / 2}H${w / 2 - r}A${r} ${r} 0 0 1 ${w / 2} ${-h / 2 + r}V${h / 2 - r}A${r} ${r} 0 0 1 ${w / 2 - r} ${h / 2}H${-w / 2 + r}A${r} ${r} 0 0 1 ${-w / 2} ${h / 2 - r}V${-h / 2 + r}A${r} ${r} 0 0 1 ${-w / 2 + r} ${-h / 2}Z`;
export const disc = (r: number) => `M${-r} 0A${r} ${r} 0 0 1 ${r} 0A${r} ${r} 0 0 1 ${-r} 0Z`;
