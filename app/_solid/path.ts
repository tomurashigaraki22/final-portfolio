/** Turn SVG path data (one closed shape) into straight steps. */
function flatten(d: string, steps: number) {
  const x: number[] = [], y: number[] = [];
  let X = 0, Y = 0, X0 = 0, Y0 = 0, cx = 0, cy = 0, was = "";
  const to = (a: number, b: number) => { x.push(a); y.push(b); X = a; Y = b; };
  const curve = (x1: number, y1: number, x2: number, y2: number, x3: number, y3: number) => {
    const a = X, b = Y;
    for (let i = 1; i <= steps; i++) {
      const t = i / steps, u = 1 - t;
      to(u * u * u * a + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t * t * t * x3, u * u * u * b + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t * t * t * y3);
    }
    cx = x2; cy = y2;
  };
  // Upright ovals only, worked out as circles in a stretched space.
  const arc = (r: number, ry: number, large: number, sweep: number, x2: number, yEnd: number) => {
    const f = r / ry, y2 = yEnd * f;
    const a = X, b = Y * f, dx = x2 - a, dy = y2 - b, q = Math.hypot(dx, dy);
    r = Math.max(r, q / 2);
    const h = Math.sqrt(Math.max(0, r * r - (q * q) / 4)) * (large === sweep ? -1 : 1);
    const mx = (a + x2) / 2 - (dy / q) * h, my = (b + y2) / 2 + (dx / q) * h;
    const from = Math.atan2(b - my, a - mx);
    let turn = Math.atan2(y2 - my, x2 - mx) - from;
    if (sweep && turn < 0) turn += Math.PI * 2;
    if (!sweep && turn > 0) turn -= Math.PI * 2;
    for (let i = 1; i <= steps; i++) to(mx + Math.cos(from + (turn * i) / steps) * r, (my + Math.sin(from + (turn * i) / steps) * r) / f);
  };
  const size: Record<string, number> = { M: 2, L: 2, H: 1, V: 1, C: 6, S: 4, Q: 4, A: 7, Z: 0 };
  for (const [, c, rest] of d.matchAll(/([a-zA-Z])([^a-zA-Z]*)/g)) {
    const C = c.toUpperCase(), rel = c !== C;
    const v = (rest.match(/-?(?:\d+\.?\d*|\.\d+)/g) ?? []).map(Number);
    const n = size[C];
    if (n === undefined) throw new Error(`Path command ${c} is not supported`);
    for (let i = 0; i === 0 || (n > 0 && i + n <= v.length); i += n || 1) {
      const ox = rel ? X : 0, oy = rel ? Y : 0;
      const p = (k: number) => v[i + k] + ((k % 2 ? oy : ox));
      if (C === "M" && !i) { to(p(0), p(1)); X0 = X; Y0 = Y; }
      else if (C === "M" || C === "L") to(p(0), p(1));
      else if (C === "H") to(v[i] + ox, Y);
      else if (C === "V") to(X, v[i] + oy);
      else if (C === "C") curve(p(0), p(1), p(2), p(3), p(4), p(5));
      else if (C === "S") { const s = was === "C" || was === "S"; curve(s ? 2 * X - cx : X, s ? 2 * Y - cy : Y, p(0), p(1), p(2), p(3)); }
      else if (C === "Q") { const a = X, b = Y; curve(a + (p(0) - a) * 2 / 3, b + (p(1) - b) * 2 / 3, p(2) + (p(0) - p(2)) * 2 / 3, p(3) + (p(1) - p(3)) * 2 / 3, p(2), p(3)); }
      else if (C === "A") arc(v[i], v[i + 1], v[i + 3], v[i + 4], v[i + 5] + ox, v[i + 6] + oy);
      else if (C === "Z") to(X0, Y0);
      was = C;
      if (!n) break;
    }
  }
  return x.map((v, i): Point => [v, y[i]]);
}
export type Point = [number, number];
/** Every closed outline in a path, without repeated points. */
export const outlines = (d: string, steps = 7) =>
  d.split(/(?=M)/).map((q) => {
    const p = flatten(q, steps);
    return p.filter(([x, y], i) => {
      const [a, b] = p[(i + p.length - 1) % p.length];
      return Math.hypot(x - a, y - b) > 0.35;
    });
  }).filter((p) => p.length > 2);
