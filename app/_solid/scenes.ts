import { GLYPHS, LINES } from "./glyphs";
import { OWL_BODY, OWL_EYES, OWL_PUPILS } from "./owl";
import { cut, disc, link, slab, type Solid } from "./solids";

export type RGB = [number, number, number];
export type Look = { face: RGB; side: RGB; /** 0 lacquer, 1 polished metal. */ metal?: number };
export type Pose = { x: number; y: number; z: number; rx: number; ry: number; rz: number; s: number; /** Squash, for blinking. */ sy?: number };
export type Box = { x: number; y: number; w: number; h: number };
/** What a pose can depend on. `u` runs from 1 (away) to 0 (in place). */
export type Now = { t: number; s: number; u: number; look: { x: number; y: number }; W: number; H: number; still: boolean };
export type Part = { solid: Solid; paint: Look; /** Turn in the queue. */ turn: number; long: number; pose: (n: Now) => Pose; /** Typed letters carry their right edge, for the caret. */ edge?: number };

export const BLACK: Look = { face: [0.0035, 0.0035, 0.004], side: [0.66, 0.67, 0.71] };
const LACQUER: Look = { face: [0.004, 0.004, 0.005], side: [0.02, 0.02, 0.024] };
export const GREEN: Look = { face: [0.001, 0.27, 0.085], side: [0.0, 0.17, 0.055], metal: 0.55 };
const GOLD: Look = { face: [0.83, 0.47, 0.06], side: [0.62, 0.32, 0.03], metal: 1 };
const RED: Look = { face: [0.62, 0.02, 0.02], side: [0.36, 0.01, 0.01], metal: 0.55 };

const store = new Map<string, Solid>();
const once = (key: string, make: () => Solid) => {
  let s = store.get(key);
  if (!s) store.set(key, (s = make()));
  return s;
};

/** Letters that swing up into place one at a time, like the hammers of a typewriter. */
export function letters(text: string, b: Box, view: Box, first: number, small: boolean): Part[] {
  const k = b.w / view.w;
  return LINES[text].g.map(([name, at], i) => ({
    solid: once(name + small, () => cut(GLYPHS[name], { depth: 92, bevel: small ? 6 : 5, grow: small ? 5 : 2.5 })),
    paint: BLACK,
    turn: first + i,
    long: 0.62,
    edge: at + (LINES[text].g[i + 1]?.[1] ?? LINES[text].w) - at,
    pose: ({ t, u, look, still }) => {
      const wave = still ? 0 : Math.sin(t * 0.7 - (first + i) * 0.42);
      return {
        x: b.x + (at - view.x) * k,
        y: b.y - view.y * k + u * k * 120,
        z: u * k * 700,
        rx: 0.1 - look.y * 0.12 - u * 1.9,
        ry: -0.17 + look.x * 0.2 + wave * 0.045,
        rz: 0,
        s: k * Math.min(1, (1 - u) * 5),
      };
    },
  }));
}

const swing = (n: Now, x: number, y: number, s: number, side = 1): Pose => ({
  x: x + n.u * n.W * 0.42 * side, y: y - n.u * n.H * 0.3, z: 40 + n.u * 640, rx: n.u * 1.4, ry: n.u * -3.4 * side, rz: n.u * 0.7 * side, s,
});

/** WatchUp's owl. It looks at the pointer, and blinks. */
export function owl(b: Box): Part[] {
  const k = b.w / 1379, x = b.x + b.w / 2, y = b.y + b.h / 2;
  const shift = (d: string, dx: number, dy: number) => ({ d, dx, dy });
  const body = shift(OWL_BODY, -690, -481);
  const lay = (n: Now): Pose => {
    const p = swing(n, x, y, k);
    p.ry += -0.24 + n.look.x * 0.3 + (n.still ? 0 : Math.sin(n.t * 0.6) * 0.1) + (n.s - 0.5) * 0.5;
    p.rx += 0.08 - n.look.y * 0.18;
    return p;
  };
  const solid = (key: string, d: string, cx: number, cy: number, depth: number, z: number) => once(key, () => {
    const m = cut(d, { depth, bevel: 13, z });
    for (let i = 0; i < m.v.length; i += 7) { m.v[i] -= cx; m.v[i + 1] -= cy; }
    return m;
  });
  return [
    { solid: solid("owl", body.d, 690, 481, 95, -40), paint: GREEN, turn: 0, long: 1.25, pose: lay },
    ...OWL_PUPILS.slice(0, 2).map((d, i): Part => {
      const e = OWL_EYES[i];
      return {
        solid: solid("eye" + i, d, 690, e.cy, 80, -28), paint: LACQUER, turn: 0, long: 1.25,
        pose: (n) => {
          const p = lay(n);
          const beat = n.t % 3.8;
          const shut = n.still ? 0 : Math.max(0, 1 - Math.abs(beat - 0.13) / 0.13, 1 - Math.abs(beat - 0.45) / 0.13);
          const dy = (e.cy - 481) * k;
          return { ...p, x: p.x + n.look.x * 14 * k, y: p.y + dy * Math.cos(p.rx) + n.look.y * 14 * k, z: p.z + dy * Math.sin(p.rx), sy: 1 - shut * 0.92 };
        },
      };
    }),
  ];
}

/** A chain pulled in across the corner of the screen, with one gold link. */
export function chain(b: Box, n = 8): Part[] {
  const L = b.w * 0.115;
  const black = once("link", () => link(100, 47, 15.5));
  return Array.from({ length: n }, (_, i) => ({
    solid: black, paint: i === 4 ? GOLD : LACQUER, turn: i * 0.55, long: 1.3,
    pose: (q) => {
      const go = (i - (n - 1) / 2) * L * 1.42 + (q.s - 0.5) * -L * 1.6 + q.u * q.W * 1.1;
      const wave = q.still ? 0 : q.t * 0.5;
      const at = (d: number) => [d, -d * 0.34 + Math.sin(d / (L * 3) + wave) * L * 0.28];
      const [X, Y] = at(go), [X2, Y2] = at(go + 4);
      return { x: b.x + b.w / 2 + X, y: b.y + b.h / 2 + Y, z: 70, rx: (i % 2) * 1.35 + 0.35 + Math.sin(wave + i) * 0.08, ry: 0.12, rz: Math.atan2(Y2 - Y, X2 - X), s: L / 100 };
    },
  }));
}

/** Coins that spin in beside the phones. */
export function coins(b: Box): Part[] {
  const coin = once("coin", () => cut(disc(100), { depth: 26, bevel: 8, both: true, steps: 40, z: -13 }));
  const mark = once("mark", () => {
    const m = cut(GLYPHS.K, { depth: 40, bevel: 5, grow: 5, both: true, z: -20 });
    for (let i = 0; i < m.v.length; i += 7) { m.v[i] = (m.v[i] - 345) * 0.15; m.v[i + 1] = (m.v[i + 1] + 350) * 0.15; }
    return m;
  });
  const spots: [number, number, number, number][] = [[0.04, 0.24, 0.12, 0.5], [0.97, 0.16, 0.085, -0.6], [0.96, 0.74, 0.14, -0.35], [0.03, 0.83, 0.075, 0.7]];
  return spots.flatMap(([fx, fy, r, turn], i) => {
    const pose = (n: Now): Pose => {
      const p = swing(n, b.x + b.w * fx, b.y + b.h * fy + (n.still ? 0 : Math.sin(n.t * 0.9 + i * 1.7) * 7), (b.w * r) / 100, i % 3 ? 1 : -1);
      p.z += 40;
      p.ry += turn + (n.still ? 0 : Math.sin(n.t * 0.55 + i * 2) * 0.55) + (n.s - 0.5) * 2 + n.look.x * 0.2;
      p.rx += 0.22;
      p.rz += -0.15 + i * 0.12;
      return p;
    };
    return [{ solid: coin, paint: GOLD, turn: i, long: 1.2, pose }, { solid: mark, paint: LACQUER, turn: i, long: 1.2, pose }];
  });
}

/** Trading candles that keep moving. */
export function candles(b: Box): Part[] {
  const set: [number, number, number][] = [[0.18, 0.34, 1], [0.34, 0.24, 0], [0.3, 0.42, 1], [0.48, 0.3, 1], [0.62, 0.22, 0], [0.56, 0.5, 1], [0.8, 0.32, 1]];
  const g = b.w / set.length;
  return set.map(([up, tall, good], i) => {
    const h = tall * b.h, w = g * 0.5;
    // Cut at ten times the size, so the small corners keep their shape.
    const W = w * 10, T = h * 10;
    const solid = once(`candle${i}-${Math.round(w)}-${Math.round(h)}`, () => {
      const body = cut(slab(W, T, W * 0.12), { depth: W * 0.8, bevel: W * 0.08, both: true, z: -W * 0.4 });
      const wick = cut(slab(W * 0.14, T + W * 1.9, W * 0.06), { depth: W * 0.14, bevel: W * 0.05, both: true, z: -W * 0.07 });
      const v = new Float32Array(body.v.length + wick.v.length), ix = new Uint32Array(body.i.length + wick.i.length);
      v.set(body.v); v.set(wick.v, body.v.length); ix.set(body.i); ix.set(wick.i.map((q) => q + body.v.length / 7), body.i.length);
      return { v, i: ix };
    });
    return {
      solid, paint: good ? GREEN : RED, turn: i * 0.8, long: 1,
      pose: (n) => ({
        x: b.x + g * (i + 0.5),
        y: b.y + b.h * (1 - up) + (n.still ? 0 : Math.sin(n.t * 0.8 + i * 1.3) * b.h * 0.05) - (n.s - 0.5) * b.h * 0.12 * (good ? 1 : -1) + n.u * b.h * 1.1,
        z: 60 + n.u * 260, rx: 0.14 + n.u * 1.2, ry: -0.5 + n.look.x * 0.35 + (n.still ? 0 : Math.sin(n.t * 0.5 + i * 0.5) * 0.14) + n.u * 3, rz: 0, s: Math.min(1, (1 - n.u) * 4) / 10,
      }),
    };
  });
}

/** The naira sign, for Tsion Ark. */
export function naira(b: Box): Part[] {
  const solid = once("naira", () => {
    const m = cut(GLYPHS.naira, { depth: 76, bevel: 9, grow: 9, both: true, z: -38 });
    for (let i = 0; i < m.v.length; i += 7) { m.v[i] -= 325; m.v[i + 1] += 350; }
    return m;
  });
  return [{
    solid, paint: GOLD, turn: 0, long: 1.25,
    pose: (n) => {
      const p = swing(n, b.x + b.w / 2, b.y + b.h / 2, b.h / 760, -1);
      p.ry += -0.35 + (n.still ? 0 : Math.sin(n.t * 0.6) * 0.3) + (n.s - 0.5) * 0.8 + n.look.x * 0.25;
      p.rx += 0.1 - n.look.y * 0.15;
      p.z += 40;
      return p;
    },
  }];
}

/** The typing mark. */
export const caret = () => once("caret", () => cut(slab(26, 760, 13), { depth: 60, bevel: 10 }));
