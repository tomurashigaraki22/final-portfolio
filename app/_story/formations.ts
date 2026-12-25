/**
 * Every shape the 256 squares can take. Square `i` always stands for bit `i`
 * of the message's fingerprint, so its identity survives from shape to shape.
 */
export const COUNT = 256;

export type Rect = { x: number; y: number; w: number; h: number };

/** One square: centre, size, rotation, and which of the chapter's colours. */
export type Cell = {
  x: number;
  y: number;
  w: number;
  h: number;
  r: number;
  /** 0 ink, 1 mid grey, 2 barely there */
  tone: 0 | 1 | 2;
};

export type Scene = {
  stage: Rect;
  /** How far through the chapter's own scroll we are, 0 to 1. */
  p: number;
  /** Seconds. Frozen when the visitor prefers reduced motion. */
  time: number;
  bits: number[];
  bytes: Uint8Array;
  pointer: { x: number; y: number; on: boolean };
  viewport: { w: number; h: number };
  navBottom: number;
};

export type Formation = (i: number, s: Scene, o: Cell) => void;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/** Stable per-square noise, 0 to 1. */
export const noise = (i: number, salt = 0) => {
  const x = Math.sin(i * 127.1 + salt * 311.7) * 43758.5453;
  return x - Math.floor(x);
};

const square = (o: Cell, size: number) => {
  o.w = size;
  o.h = size;
  o.r = 0;
};

/** The fingerprint itself: 16 by 16, filled where the bit is 1. */
const grid: Formation = (i, s, o) => {
  const side = Math.min(s.stage.w, s.stage.h) * 0.86;
  const c = side / 16;
  o.x = s.stage.x + s.stage.w / 2 + ((i % 16) - 7.5) * c;
  o.y = s.stage.y + s.stage.h / 2 + ((i >> 4) - 7.5) * c;
  square(o, s.bits[i] ? c * 0.8 : c * 0.14);
  o.tone = 0;
};

/** Turns a mask into exactly 256 points, sampled evenly across it. */
function sample(cols: number, rows: number, inside: (x: number, y: number) => boolean) {
  const hits: [number, number][] = [];
  for (let y = 0; y < rows; y++)
    for (let x = 0; x < cols; x++) if (inside(x, y)) hits.push([x, y]);
  return Array.from(
    { length: COUNT },
    (_, i) => hits[Math.floor((i * hits.length) / COUNT)],
  );
}

const KEY_W = 34;
const KEY_H = 17;
const keyPoints = sample(KEY_W, KEY_H, (x, y) => {
  const d = Math.hypot(x - 8, y - 8);
  if (d <= 8.3 && d >= 4) return true;
  if (x > 15 && y >= 7 && y <= 9) return true;
  return (x >= 25 && x <= 27 && y > 9 && y <= 14) || (x >= 31 && y > 9 && y <= 13);
});

/** A key. The signature sweeps along it as the chapter scrolls. */
const key: Formation = (i, s, o) => {
  const [kx, ky] = keyPoints[i];
  const c = Math.min((s.stage.w * 0.92) / KEY_W, (s.stage.h * 0.8) / KEY_H);
  o.x = s.stage.x + s.stage.w / 2 + (kx - KEY_W / 2 + 0.5) * c;
  o.y = s.stage.y + s.stage.h / 2 + (ky - KEY_H / 2 + 0.5) * c;
  square(o, c * 0.78);
  o.tone = kx / KEY_W < s.p * 1.5 - 0.15 ? 0 : 2;
};

/** Where each of the four validators sits, as fractions of the stage. */
export const NODES = [
  [0.22, 0.24],
  [0.78, 0.24],
  [0.78, 0.76],
  [0.22, 0.76],
] as const;

/** When each validator's vote lands. The third one makes it final. */
export const votedAt = (n: number) => 0.1 + n * 0.17;
const FINAL_AT = votedAt(2) + 0.08;

const validators: Formation = (i, s, o) => {
  const node = ((i % 16) >> 3) ^ (i >> 7 ? 3 : 0);
  const [nx, ny] = NODES[node];
  const merge = clamp((s.p - FINAL_AT) / 0.22);
  const m = merge * merge * (3 - 2 * merge);
  const c = (Math.min(s.stage.w, s.stage.h) * 0.86) / 16;
  const col = i % 16;
  const row = i >> 4;
  const small = c * 0.82;
  const ax = s.stage.x + s.stage.w * nx + ((col % 8) - 3.5) * small;
  const ay = s.stage.y + s.stage.h * ny + ((row % 8) - 3.5) * small;
  const bx = s.stage.x + s.stage.w / 2 + (col - 7.5) * c;
  const by = s.stage.y + s.stage.h / 2 + (row - 7.5) * c;
  o.x = ax + (bx - ax) * m;
  o.y = ay + (by - ay) * m;
  const voted = s.p > votedAt(node);
  square(o, (s.bits[i] || (voted && m < 0.5) ? 0.8 : 0.16) * (small + (c - small) * m));
  o.tone = voted ? 0 : 2;
};

/** 32 candles of 8 squares, their prices walked from the fingerprint. */
const candles: Formation = (i, s, o) => {
  const n = i >> 3;
  const part = i & 7;
  let open = 0;
  let lo = 0;
  let hi = 0;
  let close = 0;
  let at = 0;
  for (let k = 0; k < 32; k++) {
    const live = k === 31 ? Math.sin(s.time * 2.1) * 26 + Math.sin(s.time * 5.3) * 9 : 0;
    const next = at + (s.bytes[k] - 122) * 0.55 + live;
    if (k === n) {
      open = at;
      close = next;
    }
    lo = Math.min(lo, at, next);
    hi = Math.max(hi, at, next);
    at = next;
  }
  const { x, y, w, h } = s.stage;
  const step = (w * 0.94) / 32;
  const scale = (h * 0.72) / Math.max(1, hi - lo);
  const Y = (v: number) => y + h * 0.86 - (v - lo) * scale;
  const top = Y(Math.max(open, close));
  const body = Math.max(6, Math.abs(open - close) * scale);
  o.x = x + w * 0.03 + (n + 0.5) * step;
  o.r = 0;
  // Drawn left to right as the chapter opens.
  const shown = clamp(s.p * 5 * 1.4 + 1.2 - n / 24);
  if (part < 6) {
    o.w = step * 0.68;
    o.h = body / 6 + 0.6;
    o.y = top + (part + 0.5) * (body / 6);
  } else {
    const wick = 6 + noise(n, part) * h * 0.07;
    o.w = Math.max(1.5, step * 0.12);
    o.h = wick;
    o.y = part === 6 ? top - wick / 2 : top + body + wick / 2;
  }
  o.h *= shown;
  o.tone = close >= open ? 0 : 1;
};

/** A package. A scan line runs down it and marks each square as checked. */
export const scanY = (s: Scene) => clamp(s.p * 1.35 - 0.1);
const scan: Formation = (i, s, o) => {
  grid(i, s, o);
  const c = (Math.min(s.stage.w, s.stage.h) * 0.86) / 16;
  const row = (i >> 4) / 16;
  const done = row < scanY(s);
  const near = Math.abs(row - scanY(s)) < 0.05 && s.p > 0.03 && scanY(s) < 1;
  square(o, near ? c * 0.96 : done ? c * 0.8 : s.bits[i] ? c * 0.8 : c * 0.14);
  o.tone = done ? 0 : 2;
};

/** The fingerprint loses its grip and lands in a heap. */
const crash: Formation = (i, s, o) => {
  grid(i, s, o);
  const c = (Math.min(s.stage.w, s.stage.h) * 0.86) / 16;
  const startX = o.x;
  const startY = o.y;
  square(o, c * 0.8);
  const delay = noise(i, 1) * 0.22 + (15 - (i >> 4)) * 0.012;
  const t = clamp((s.p - 0.06 - delay) / 0.3);
  const cols = 24;
  const col = Math.floor(noise(i, 2) * cols);
  const pile = Math.floor(i / cols) * (0.55 + 0.45 * Math.sin((col / (cols - 1)) * Math.PI));
  const floor = s.stage.y + s.stage.h - c * 0.6 - pile * c * 0.82;
  const endX = s.stage.x + s.stage.w * (0.06 + (0.88 * (col + noise(i, 3) * 0.8)) / cols);
  o.x = startX + (endX - startX) * t;
  o.y = startY + (floor - startY) * t * t;
  o.r = t * (noise(i, 4) - 0.5) * 5;
  o.tone = s.bits[i] ? 0 : 1;
};

/** A monitor trace: flat, then a beat, travelling left. */
const beat = (u: number) => {
  const v = u - Math.floor(u);
  if (v < 0.42 || v > 0.62) return 0;
  const k = (v - 0.42) / 0.2;
  if (k < 0.2) return Math.sin(k * 5 * Math.PI) * 0.16;
  if (k < 0.42) return -((k - 0.2) / 0.22) * 0.25;
  if (k < 0.58) return -0.25 + ((k - 0.42) / 0.16) * 1.25;
  if (k < 0.74) return 1 - ((k - 0.58) / 0.16) * 1.4;
  return -0.4 + ((k - 0.74) / 0.26) * 0.4;
};
const heartbeat: Formation = (i, s, o) => {
  const u = i / (COUNT - 1);
  const { x, y, w, h } = s.stage;
  const alive = clamp(s.p * 4);
  o.x = x + u * w;
  const at = (v: number) => y + h * 0.55 - beat(v * 2 + s.time * 0.35) * h * 0.4 * alive;
  const here = at(u);
  const next = at(u + 1 / COUNT);
  const size = Math.max(5, w / 90);
  square(o, size);
  // Each square stretches to meet its neighbour, so the spikes stay solid.
  o.y = (here + next) / 2;
  o.h = Math.abs(next - here) + size;
  o.tone = 0;
};

/** Eight tables from above, ten chairs each, filling as you scroll. */
const tables: Formation = (i, s, o) => {
  const { x, y, w, h } = s.stage;
  const wide = w > h * 1.15;
  const cols = wide ? 4 : 2;
  const rows = 8 / cols;
  const t = i >> 5;
  const k = i & 31;
  const cw = w / cols;
  const ch = h / rows;
  const u = Math.min(cw, ch) * 0.115;
  const cx = x + ((t % cols) + 0.5) * cw;
  const cy = y + (Math.floor(t / cols) + 0.5) * ch;
  o.r = 0;
  if (k < 12) {
    o.x = cx + ((k % 4) - 1.5) * u;
    o.y = cy + (Math.floor(k / 4) - 1) * u;
    square(o, u * 0.86);
    o.tone = 1;
    return;
  }
  const seat = (k - 12) >> 1;
  const back = (k - 12) & 1;
  const a = (seat / 10) * Math.PI * 2 - Math.PI / 2;
  const order = (t * 10 + seat + noise(t * 10 + seat, 9) * 14) / 92;
  const taken = order < s.p * 1.35 - 0.1;
  const d = u * (back ? 3.75 : 3.05);
  o.x = cx + Math.cos(a) * d;
  o.y = cy + Math.sin(a) * d;
  o.r = a;
  o.w = back ? u * 0.3 : u * 0.78;
  o.h = back ? u * 0.9 : u * 0.78;
  if (!taken && !back) o.w = o.h = u * 0.3;
  o.tone = taken ? 0 : 2;
};

/** A street of windows. They go dark one by one unless someone is near. */
const TOWN = [5, 8, 6, 10, 7, 11, 6, 9, 5, 8, 12, 7, 10, 6, 9, 5];
const townPoints = (() => {
  const pts: [number, number][] = [];
  TOWN.forEach((height, b) => {
    for (let f = 0; f < height; f++) pts.push([b * 2.3, f], [b * 2.3 + 1, f]);
  });
  // Whatever is left becomes the pavement.
  const left = COUNT - pts.length;
  for (let i = 0; i < left; i++) pts.push([(i / Math.max(1, left - 1)) * 35.5, -1]);
  return pts.slice(0, COUNT);
})();
const town: Formation = (i, s, o) => {
  const [tx, ty] = townPoints[i];
  const { x, y, w, h } = s.stage;
  const cx = w / 36.5;
  const cy = Math.min(h / 14, cx * 1.9);
  o.x = x + (tx + 0.5) * cx;
  o.y = y + h * 0.94 - (ty + 1) * cy;
  o.r = 0;
  if (ty < 0) {
    o.w = cx * 1.4;
    o.h = 3;
    o.tone = 2;
    return;
  }
  o.w = cx * 0.72;
  o.h = cy * 0.7;
  const near =
    s.pointer.on && Math.hypot(s.pointer.x - o.x, s.pointer.y - o.y) < Math.max(70, w * 0.13);
  const lit = noise(i, 7) > s.p * 1.25 - 0.1 || i === 77 || near;
  o.tone = lit ? 0 : 2;
};

/** A thin rule under the header, so the full list can have the screen. */
const strip: Formation = (i, s, o) => {
  const c = s.viewport.w / COUNT;
  o.x = (i + 0.5) * c;
  o.y = s.navBottom;
  o.w = c + 0.5;
  o.h = s.bits[i] ? 4 : 1;
  o.r = 0;
  o.tone = 0;
};

/** The squares line up around a picture of the real product. */
export const frameRect = (stage: Rect): Rect => {
  const w = Math.min(stage.w * 0.94, stage.h * 0.84 * 2);
  return {
    x: stage.x + (stage.w - w) / 2,
    y: stage.y + (stage.h - w / 2) / 2,
    w,
    h: w / 2,
  };
};
const frame: Formation = (i, s, o) => {
  const f = frameRect(s.stage);
  const pad = Math.max(9, f.w * 0.02);
  const w = f.w + pad * 2;
  const h = f.h + pad * 2;
  const per = 2 * (w + h);
  let d = (((i + 0.5) / COUNT) * per + s.time * 6) % per;
  const x0 = f.x - pad;
  const y0 = f.y - pad;
  if (d < w) [o.x, o.y] = [x0 + d, y0];
  else if ((d -= w) < h) [o.x, o.y] = [x0 + w, y0 + d];
  else if ((d -= h) < w) [o.x, o.y] = [x0 + w - d, y0 + h];
  else [o.x, o.y] = [x0, y0 + h - (d - w)];
  const c = per / COUNT;
  square(o, s.bits[i] ? c * 0.5 : c * 0.2);
  o.tone = 0;
};

export const formations = {
  grid,
  key,
  validators,
  candles,
  scan,
  crash,
  heartbeat,
  tables,
  town,
  strip,
  frame,
} satisfies Record<string, Formation>;

export type FormationName = keyof typeof formations;
