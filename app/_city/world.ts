import { BufferAttribute, BufferGeometry, Vector3 } from "three";

/**
 * The city, grown from one seed. One unit is one floor. Everything that does
 * not move is merged into a single geometry, and the shader reads what each
 * face is from `info`: kind, seed, room width, share of rooms lit.
 */
export const GLASS = 0;
export const STONE = 1;
export const GROUND = 2;
export const MATTE = 3;
export const GLOW = 4;
export const ROOM = 5;
export const CODE = 6;
export const LEAF = 7;
export const PITCH = 24;

type RGB = [number, number, number];
type Info = [number, number, number, number];
type V3 = [number, number, number];

export function rng(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Rim = { x: number; z: number; nx: number; nz: number; s: number };

/** A rounded rectangle, walked so that "along" is always to the right as seen from outside. */
function rim(w: number, d: number, r: number, seg: number): { pts: Rim[]; length: number } {
  const pts: Rim[] = [];
  const signs = [[1, 1], [1, -1], [-1, -1], [-1, 1]];
  let s = 0;
  for (let k = 0; k <= 4; k++) {
    const [sx, sz] = signs[k % 4];
    for (let i = 0; i <= (k === 4 ? 0 : seg); i++) {
      const a = ((k % 4) + i / seg) * (Math.PI / 2);
      const nx = Math.sin(a);
      const nz = Math.cos(a);
      const x = sx * (w / 2 - r) + nx * r;
      const z = sz * (d / 2 - r) + nz * r;
      const last = pts.at(-1);
      if (last) s += Math.hypot(x - last.x, z - last.z);
      pts.push({ x, z, nx, nz, s });
    }
  }
  return { pts, length: s };
}

export type Tower = {
  x: number; z: number; w: number; d: number; y?: number; h: number;
  r?: number; twist?: number; taper?: number; kind?: number; seed: number; lit: number; tint: RGB; room?: number; roof?: RGB;
};

export class Builder {
  private p: number[] = [];
  private n: number[] = [];
  private u: number[] = [];
  private i: number[] = [];
  private t: number[] = [];
  private ix: number[] = [];

  vert(p: V3, n: V3, uv: [number, number], info: Info, tint: RGB) {
    this.p.push(...p);
    this.n.push(...n);
    this.u.push(...uv);
    this.i.push(...info);
    this.t.push(...tint);
    return this.p.length / 3 - 1;
  }
  quad(a: V3, b: V3, c: V3, d: V3, n: V3, info: Info, tint: RGB, w = 1, h = 1) {
    const i = this.vert(a, n, [0, 0], info, tint);
    this.vert(b, n, [w, 0], info, tint);
    this.vert(c, n, [w, h], info, tint);
    this.vert(d, n, [0, h], info, tint);
    this.ix.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  box(cx: number, y: number, cz: number, w: number, h: number, d: number, info: Info, tint: RGB, turn = 0) {
    const c = Math.cos(turn);
    const s = Math.sin(turn);
    const at = (x: number, yy: number, z: number): V3 => [cx + x * c + z * s, y + yy, cz - x * s + z * c];
    const dir = (x: number, yy: number, z: number): V3 => [x * c + z * s, yy, -x * s + z * c];
    const X = w / 2;
    const Z = d / 2;
    this.quad(at(-X, 0, Z), at(X, 0, Z), at(X, h, Z), at(-X, h, Z), dir(0, 0, 1), info, tint, w, h);
    this.quad(at(X, 0, Z), at(X, 0, -Z), at(X, h, -Z), at(X, h, Z), dir(1, 0, 0), info, tint, d, h);
    this.quad(at(X, 0, -Z), at(-X, 0, -Z), at(-X, h, -Z), at(X, h, -Z), dir(0, 0, -1), info, tint, w, h);
    this.quad(at(-X, 0, -Z), at(-X, 0, Z), at(-X, h, Z), at(-X, h, -Z), dir(-1, 0, 0), info, tint, d, h);
    this.quad(at(-X, h, Z), at(X, h, Z), at(X, h, -Z), at(-X, h, -Z), [0, 1, 0], info, tint, w, d);
    this.quad(at(-X, 0, -Z), at(X, 0, -Z), at(X, 0, Z), at(-X, 0, Z), [0, -1, 0], info, tint, w, d);
  }
  /** A thin square bar between two points: cranes, masts, frames. */
  bar(a: Vector3, b: Vector3, r: number, info: Info, tint: RGB) {
    const f = b.clone().sub(a).normalize();
    const side = new Vector3(0, 1, 0).cross(f);
    if (side.lengthSq() < 1e-4) side.set(1, 0, 0);
    side.normalize();
    const up = f.clone().cross(side).normalize();
    const corner = (o: Vector3, i: number, j: number): V3 => o.clone().addScaledVector(side, i * r).addScaledVector(up, j * r).toArray() as V3;
    for (const [i, j, k, l, nn] of [[1, -1, 1, 1, side], [-1, 1, -1, -1, side.clone().negate()], [1, 1, -1, 1, up], [-1, -1, 1, -1, up.clone().negate()]] as [number, number, number, number, Vector3][]) {
      this.quad(corner(a, i, j), corner(b, i, j), corner(b, k, l), corner(a, k, l), nn.toArray() as V3, info, tint);
    }
  }
  tower(o: Tower) {
    const { x, z, w, d, h, y = 0, r = 0, twist = 0, taper = 0, kind = GLASS, seed, lit, tint, room = 2.4 } = o;
    const { pts, length } = rim(w, d, Math.max(r, 0.001), r > 2 ? 9 : r > 0.1 ? 4 : 1);
    const rooms = Math.max(4, Math.round(length / room));
    const info: Info = [kind, seed, length / rooms, lit];
    const steps = twist || taper ? Math.max(2, Math.round(h / 2)) : 1;
    const rows: number[][] = [];
    for (let k = 0; k <= steps; k++) {
      const f = k / steps;
      const a = twist * f;
      const s = 1 - taper * f * f;
      const c = Math.cos(a);
      const q = Math.sin(a);
      rows.push(pts.map((p) =>
        this.vert([x + (p.x * c + p.z * q) * s, y + h * f, z + (-p.x * q + p.z * c) * s], [p.nx * c + p.nz * q, 0, -p.nx * q + p.nz * c], [(p.s / length) * rooms, h * f], info, tint)));
    }
    for (let k = 0; k < steps; k++) {
      for (let i = 0; i < pts.length - 1; i++) {
        const [a, b, c, e] = [rows[k][i], rows[k][i + 1], rows[k + 1][i + 1], rows[k + 1][i]];
        this.ix.push(a, b, c, a, c, e);
      }
    }
    // Lid and underside.
    for (const [row, ny] of [[rows[steps], 1], [rows[0], -1]] as [number[], number][]) {
      const top: Info = [MATTE, seed, 1, 0];
      const col: RGB = o.roof ?? [0.05, 0.055, 0.06];
      const yy = ny > 0 ? y + h : y;
      const mid = this.vert([x, yy, z], [0, ny, 0], [0, 0], top, col);
      const ring = row.map((v) => this.vert([this.p[v * 3], yy, this.p[v * 3 + 2]], [0, ny, 0], [0, 0], top, col));
      for (let i = 0; i < ring.length - 1; i++) {
        if (ny > 0) this.ix.push(mid, ring[i], ring[i + 1]);
        else this.ix.push(mid, ring[i + 1], ring[i]);
      }
    }
    return { length, rooms, pts };
  }
  /** Round-ish clump of leaves. */
  tree(x: number, z: number, h: number, seed: number) {
    this.box(x, 0, z, 0.12, h * 0.5, 0.12, [MATTE, seed, 1, 0], [0.05, 0.035, 0.025]);
    const rings = 7;
    const segs = 11;
    const R = h * 0.42;
    const ids: number[][] = [];
    for (let i = 0; i <= rings; i++) {
      const a = (i / rings) * Math.PI;
      ids.push([]);
      for (let j = 0; j <= segs; j++) {
        const b = ((j % segs) / segs) * Math.PI * 2;
        const bump = 0.8 + 0.35 * Math.sin(i * 12.9 + (j % segs) * 7.3 + seed * 90);
        const n: V3 = [Math.sin(a) * Math.sin(b), Math.cos(a), Math.sin(a) * Math.cos(b)];
        ids[i].push(this.vert([x + n[0] * R * bump, h * 0.72 + n[1] * R * 0.95 * bump, z + n[2] * R * bump], n, [0, 0], [LEAF, seed, 1, 0], [0.05, 0.085, 0.04]));
      }
    }
    for (let i = 0; i < rings; i++) for (let j = 0; j < segs; j++) this.ix.push(ids[i][j], ids[i + 1][j], ids[i + 1][j + 1], ids[i][j], ids[i + 1][j + 1], ids[i][j + 1]);
  }
  build() {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(this.p), 3));
    g.setAttribute("normal", new BufferAttribute(new Float32Array(this.n), 3));
    g.setAttribute("uv", new BufferAttribute(new Float32Array(this.u), 2));
    g.setAttribute("info", new BufferAttribute(new Float32Array(this.i), 4));
    g.setAttribute("tint", new BufferAttribute(new Float32Array(this.t), 3));
    g.setIndex(this.ix);
    return g;
  }
}

/** Where the story happens. */
export const OWL = { x: 0, z: -48, h: 84 };
export const HOME = { x: 48, z: 0, w: 15, d: 15, h: 46, floor: 26, seed: 0.777 };
export const CHAIN = { x: -72, z: -72, blocks: 11, tall: 4.6, gap: 1.25 };
export const PLOT = { x: -24, z: 24 };
export const STRIP = [
  { x: -24, h: 44, tint: [0.62, 0.7, 0.8] as RGB, seed: 0.31 },
  { x: 24, h: 58, tint: [0.8, 0.68, 0.42] as RGB, seed: 0.47 },
  { x: 72, h: 50, tint: [0.7, 0.72, 0.76] as RGB, seed: 0.59 },
];
export const STRIP_Z = -168;
export const SHOPS = { z: 98, x: -130, step: 13.5, count: 5 };

const tints: RGB[] = [[0.55, 0.72, 0.78], [0.5, 0.62, 0.7], [0.62, 0.74, 0.7], [0.7, 0.72, 0.72], [0.45, 0.58, 0.68]];
const stones: RGB[] = [[0.34, 0.3, 0.26], [0.4, 0.37, 0.33], [0.26, 0.2, 0.17], [0.3, 0.31, 0.32], [0.42, 0.35, 0.28]];

export type Solid = { x0: number; x1: number; z0: number; z1: number; h: number };

export function growCity(small: boolean) {
  const b = new Builder();
  const rand = rng(247);
  const solids: Solid[] = [];
  const pick = <T,>(a: T[]) => a[Math.floor(rand() * a.length)];
  const add = (o: Tower) => {
    solids.push({ x0: o.x - o.w / 2, x1: o.x + o.w / 2, z0: o.z - o.d / 2, z1: o.z + o.d / 2, h: (o.y ?? 0) + o.h });
    return b.tower(o);
  };
  const roofBits = (x: number, z: number, w: number, d: number, h: number) => {
    const n = 1 + Math.floor(rand() * 3);
    for (let k = 0; k < n; k++) b.box(x + (rand() - 0.5) * w * 0.5, h, z + (rand() - 0.5) * d * 0.5, 1 + rand() * w * 0.25, 0.6 + rand() * 1.4, 1 + rand() * d * 0.25, [MATTE, rand(), 1, 0], [0.07, 0.075, 0.08]);
    if (h > 40) {
      b.box(x, h, z, 0.14, 5 + rand() * 5, 0.14, [MATTE, 0, 1, 0], [0.08, 0.08, 0.08]);
      b.box(x, h + 5, z, 0.34, 0.34, 0.34, [GLOW, rand(), 1, 1], [5, 0.35, 0.2]);
    }
  };

  const reach = small ? 8 : 10;
  const key = (i: number, j: number) => `${i},${j}`;
  const low = new Set<string>();
  const taken = new Set([key(0, -2), key(2, 0), key(-3, -3), key(-1, 1), key(-1, -7), key(1, -7), key(3, -7), key(-1, -5)]);
  for (const c of [[0, -1], [1, -1], [1, 0], [0, 0], [0, 1], [1, 1], [-1, 0], [-2, -2], [-2, -1], [-1, -1], [-2, 1], [-2, 2], [-1, 2], [0, 2], [-3, 2]]) low.add(key(c[0], c[1]));
  for (let i = -3; i <= 5; i++) for (const j of [-6, -5]) low.add(key(i, j));

  for (let i = -reach; i <= reach; i++) {
    for (let j = -14; j <= 9; j++) {
      const x = i * PITCH;
      const z = j * PITCH;
      if (taken.has(key(i, j))) continue;
      if (j >= 3 && j <= 5 && i <= -2 && i >= -7) continue;
      const near = Math.exp(-Math.hypot(i * 0.8, (j + 4) * 0.7) / 5);
      if (low.has(key(i, j))) {
        // Squares, pavilions and trees keep the long views open.
        if (rand() < 0.4) add({ x, z, w: 8 + rand() * 5, d: 8 + rand() * 5, h: 2 + Math.floor(rand() * 3), r: 0.6 + rand() * 2, seed: rand(), lit: 0.5, tint: pick(tints) });
        for (let k = 0; k < 9; k++) {
          const a = rand() * 6.28;
          b.tree(x + Math.cos(a) * (6.2 + rand() * 1.2), z + Math.sin(a) * (6.2 + rand() * 1.2), 1.6 + rand() * 1.4, rand());
        }
        continue;
      }
      const roll = rand();
      const tall = 10 + near * 46 * (0.5 + rand() * 0.9) + rand() * 10;
      if (roll < 0.5) {
        const w = 10 + rand() * 5;
        const d = 10 + rand() * 5;
        const round = rand();
        const r = round < 0.25 ? Math.min(w, d) / 2 - 0.01 : round < 0.7 ? 1 + rand() * 3 : 0.2;
        const h = Math.floor(tall);
        const twist = rand() < 0.22 ? (rand() - 0.5) * 1.5 : 0;
        const lit = 0.2 + rand() * 0.3;
        const tint = pick(tints);
        const seed = rand();
        if (rand() < 0.45 && !twist) {
          const cut = Math.floor(h * (0.45 + rand() * 0.25));
          add({ x, z, w, d, h: cut, r, seed, lit, tint });
          add({ x, z, w: w * 0.74, d: d * 0.74, y: cut, h: h - cut, r: Math.min(r, (Math.min(w, d) * 0.74) / 2 - 0.01), seed: seed * 0.93, lit, tint });
          roofBits(x, z, w * 0.7, d * 0.7, h);
        } else {
          add({ x, z, w, d, h, r, twist, taper: rand() < 0.3 ? 0.25 : 0, seed, lit, tint });
          if (!twist) roofBits(x, z, w * 0.7, d * 0.7, h);
        }
      } else {
        for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
          if (rand() < 0.1) {
            b.tree(x + sx * 4, z + sz * 4, 2.4, rand());
            continue;
          }
          const glass = rand() < 0.3;
          const w = 5.8 + rand() * 1.5;
          const d = 5.8 + rand() * 1.5;
          const h = Math.floor(3 + tall * (0.25 + rand() * 0.45));
          const [cx, cz] = [x + sx * 3.9, z + sz * 3.9];
          add({ x: cx, z: cz, w, d, h, r: glass ? 0.6 : 0.08, kind: glass ? GLASS : STONE, seed: rand(), lit: 0.26 + rand() * 0.25, tint: glass ? pick(tints) : pick(stones), room: glass ? 2.2 : 1.25 });
          roofBits(cx, cz, w * 0.7, d * 0.7, h);
        }
      }
    }
  }

  // WatchUp: the tallest thing here, with a crown for the owl.
  add({ x: OWL.x, z: OWL.z, w: 16, d: 14, h: 62, r: 3.5, seed: 0.11, lit: 0.42, tint: [0.5, 0.78, 0.66] });
  add({ x: OWL.x, z: OWL.z, w: 13.5, d: 11.5, y: 62, h: OWL.h - 62, r: 3, seed: 0.13, lit: 0.5, tint: [0.5, 0.78, 0.66] });
  for (const y of [62, 84]) b.tower({ x: OWL.x, z: OWL.z, w: y === 62 ? 16.3 : 13.9, d: y === 62 ? 14.3 : 11.9, y: y - 0.12, h: 0.2, r: 3.500, kind: GLOW, seed: 0.5, lit: 0, tint: [0.12, 1.5, 0.75] });
  for (const sx of [-4.6, 4.6]) {
    b.bar(new Vector3(sx, 84, -46), new Vector3(sx, 92, -45.500), 0.14, [MATTE, 0, 1, 0], [0.06, 0.065, 0.07]);
    b.bar(new Vector3(sx, 84, -51), new Vector3(sx, 91, -45.600), 0.1, [MATTE, 0, 1, 0], [0.06, 0.065, 0.07]);
  }

  // The visitor's building, and the one room in it that is really built.
  const home = add({ x: HOME.x, z: HOME.z, w: HOME.w, d: HOME.d, h: HOME.h, r: 0.8, seed: HOME.seed, lit: 0.3, tint: [0.55, 0.68, 0.74], room: 2.600 });
  const rw = home.length / home.rooms;
  let slot = 0;
  let best = 1e9;
  let roomZ = 0;
  for (let k = 0; k < home.rooms; k++) {
    const s = (k + 0.5) * rw;
    const at = home.pts.findIndex((p) => p.s >= s);
    const p = home.pts[at];
    const q = home.pts[at - 1];
    if (!q || p.nx > -0.99 || q.nx > -0.99) continue;
    const z = q.z + (p.z - q.z) * ((s - q.s) / (p.s - q.s));
    if (Math.abs(z - 1) < best) {
      best = Math.abs(z - 1);
      slot = k;
      roomZ = z;
    }
  }
  const wall = HOME.x - HOME.w / 2;
  furnish(b, wall, HOME.floor, HOME.z + roomZ, rw);

  // The strip: three products, side by side.
  for (const s of STRIP) {
    add({ x: s.x, z: STRIP_Z, w: 17, d: 13, h: s.h, r: s.x === 24 ? 0.4 : 2.500, seed: s.seed, lit: 0.34, tint: s.tint });
    roofBits(s.x, STRIP_Z, 10, 8, s.h);
  }

  // The low street: a row of small shopfronts, and houses behind them.
  for (let k = -3; k < SHOPS.count + 4; k++) {
    const x = SHOPS.x + k * SHOPS.step;
    const h = 4 + Math.floor(rand() * 3);
    b.tower({ x, z: SHOPS.z - 5, w: 11.5, d: 9, h, r: 0.06, kind: STONE, seed: rand(), lit: 0.5, tint: pick(stones), room: 1.3 });
    b.box(x, h, SHOPS.z - 5, 11.9, 0.3, 9.4, [MATTE, 0, 1, 0], [0.14, 0.13, 0.12]);
    b.box(x, 2.15, SHOPS.z - 0.1, 9.6, 0.12, 1.5, [MATTE, 0, 1, 0], [0.1, 0.09, 0.085]);
    b.box(x + 2, h + 0.3, SHOPS.z - 7, 1.2, 1.5, 0.9, [MATTE, 0, 1, 0], [0.16, 0.11, 0.09]);
    // A bright shopfront either side of the display.
    for (const sx of [-3.3, 3.3]) b.quad([x + sx - 1.5, 0.35, SHOPS.z - 0.44], [x + sx + 1.5, 0.35, SHOPS.z - 0.44], [x + sx + 1.5, 1.9, SHOPS.z - 0.44], [x + sx - 1.5, 1.9, SHOPS.z - 0.44], [0, 0, 1], [GLASS, rand(), 1.5, 3], [1, 0.95, 0.85], 2, 1);
    b.box(x, 2.08, SHOPS.z + 0.6, 9.2, 0.05, 0.06, [GLOW, 0.3, 1, 2], [2.4, 1.4, 0.6]);
    b.tower({ x: x + 4, z: SHOPS.z - 22, w: 10, d: 10, h: 5 + Math.floor(rand() * 5), r: 0.06, kind: STONE, seed: rand(), lit: 0.4, tint: pick(stones), room: 1.3 });
  }

  // The empty plot: a fence, a slab and a line of light round the edge.
  const { x: px, z: pz } = PLOT;
  b.box(px, 0.02, pz, 15, 0.12, 15, [MATTE, 0, 1, 0], [0.16, 0.15, 0.14]);
  for (const [w, d, ox, oz] of [[15.4, 0.12, 0, 7.6], [15.4, 0.12, 0, -7.6], [0.12, 15.4, 7.6, 0], [0.12, 15.4, -7.6, 0]]) b.box(px + ox, 0.1, pz + oz, w, 0.12, d, [GLOW, 0.3, 1, 2], [0.25, 2.6, 1.3]);
  for (let k = 0; k < 9; k++) {
    const [gx, gz] = [(k % 3) - 1, Math.floor(k / 3) - 1];
    for (const [ox, oz] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) b.box(px + gx * 5 + ox, 0.1, pz + gz * 5 + oz, 0.05, 1.4 + (k % 4) * 0.4, 0.05, [MATTE, 0, 1, 0], [0.2, 0.1, 0.06]);
  }

  // Street lamps on the north to south roads.
  const lampReach = small ? 4 : 6;
  for (let i = -lampReach; i <= lampReach; i++) {
    for (let k = -16; k < 11; k++) {
      const x = i * PITCH + 12;
      const z = k * 12 + 6;
      // Nothing between the camera and the shop windows.
      if (x < -40 && z > 90 && z < 116) continue;
      for (const side of [-1, 1]) {
        b.box(x + side * 4.5, 0, z, 0.09, 2.3, 0.09, [MATTE, 0, 1, 0], [0.05, 0.05, 0.05]);
        b.box(x + side * 4.1, 2.28, z, 0.8, 0.05, 0.16, [GLOW, 0.2, 1, 2], [6, 3.7, 1.7]);
      }
    }
  }
  b.quad([-700, 0, 500], [700, 0, 500], [700, 0, -700], [-700, 0, -700], [0, 1, 0], [GROUND, 0, 1, 0], [0.04, 0.042, 0.046]);

  return { geometry: b.build(), solids, home: { slot, width: rw, x: wall, y: HOME.floor, z: HOME.z + roomZ } };
}

/** A desk, a lamp, a screen. Somebody works here. Local x runs into the building. */
function furnish(b: Builder, x: number, y: number, z: number, w: number) {
  const deep = 3.2;
  const lo = y + 0.16;
  const hi = y + 0.98;
  const wall: RGB = [0.5, 0.46, 0.4];
  const I: Info = [ROOM, 0, 1, 0];
  const [z0, z1] = [z - w / 2, z + w / 2];
  b.quad([x + deep, lo, z1], [x + deep, lo, z0], [x + deep, hi, z0], [x + deep, hi, z1], [-1, 0, 0], I, wall);
  b.quad([x, lo, z0], [x + deep, lo, z0], [x + deep, hi, z0], [x, hi, z0], [0, 0, 1], I, wall);
  b.quad([x + deep, lo, z1], [x, lo, z1], [x, hi, z1], [x + deep, hi, z1], [0, 0, -1], I, wall);
  b.quad([x, lo, z1], [x + deep, lo, z1], [x + deep, lo, z0], [x, lo, z0], [0, 1, 0], I, [0.2, 0.13, 0.08]);
  b.quad([x, hi, z0], [x + deep, hi, z0], [x + deep, hi, z1], [x, hi, z1], [0, -1, 0], I, [0.6, 0.58, 0.54]);
  const wood: RGB = [0.32, 0.19, 0.1];
  const dark: RGB = [0.04, 0.042, 0.048];
  // Desk against the far wall, screen facing the window.
  b.box(x + 2.15, lo + 0.24, z + 0.1, 0.52, 0.025, 1.35, I, wood);
  for (const [ox, oz] of [[-0.22, -0.6], [0.22, -0.6], [-0.22, 0.6], [0.22, 0.6]]) b.box(x + 2.15 + ox, lo, z + 0.1 + oz, 0.03, 0.24, 0.03, I, dark);
  b.box(x + 2.27, lo + 0.265, z + 0.16, 0.12, 0.05, 0.12, I, dark);
  b.box(x + 2.27, lo + 0.31, z + 0.16, 0.03, 0.3, 0.72, I, dark);
  b.quad([x + 2.253, lo + 0.322, z - 0.19], [x + 2.253, lo + 0.322, z + 0.51], [x + 2.253, lo + 0.598, z + 0.51], [x + 2.253, lo + 0.598, z - 0.19], [-1, 0, 0], [CODE, 0, 1, 0], [1, 1, 1]);
  b.box(x + 2.04, lo + 0.265, z + 0.16, 0.14, 0.012, 0.42, I, dark);
  b.box(x + 2.05, lo + 0.265, z - 0.26, 0.05, 0.065, 0.05, I, [0.55, 0.53, 0.5]);
  // Chair, pushed back.
  b.box(x + 1.55, lo + 0.13, z + 0.22, 0.26, 0.03, 0.28, I, [0.07, 0.1, 0.09], 0.35);
  b.box(x + 1.42, lo + 0.16, z + 0.26, 0.035, 0.26, 0.27, I, [0.07, 0.1, 0.09], 0.35);
  b.box(x + 1.55, lo, z + 0.22, 0.03, 0.13, 0.03, I, dark);
  // Lamp.
  b.box(x + 2.24, lo + 0.265, z - 0.44, 0.07, 0.012, 0.07, I, dark);
  b.box(x + 2.24, lo + 0.27, z - 0.44, 0.012, 0.26, 0.012, I, dark);
  b.box(x + 2.2, lo + 0.52, z - 0.44, 0.13, 0.055, 0.13, [ROOM, 1, 1, 0], [1, 0.8, 0.5]);
  // Shelf of books, a plant, a picture.
  const rand = rng(9);
  for (const sy of [0.22, 0.44, 0.66]) {
    b.box(x + 3.05, lo + sy - 0.02, z - 0.96, 0.24, 0.015, 0.52, I, wood);
    let at = z - 1.2;
    while (at < z - 0.76) {
      const t = 0.02 + rand() * 0.025;
      b.box(x + 3.07, lo + sy - 0.005, at + t / 2, 0.14, 0.1 + rand() * 0.06, t * 0.9, I, [0.1 + rand() * 0.5, 0.1 + rand() * 0.3, 0.08 + rand() * 0.3]);
      at += t;
    }
  }
  b.box(x + 0.6, lo, z - 1.02, 0.16, 0.15, 0.16, I, [0.5, 0.3, 0.2]);
  for (let k = 0; k < 11; k++) {
    const a = k * 2.4;
    const l = 0.14 + rand() * 0.12;
    b.bar(new Vector3(x + 0.6, lo + 0.14, z - 1.02), new Vector3(x + 0.6 + Math.cos(a) * l, lo + 0.3 + rand() * 0.22, z - 1.02 + Math.sin(a) * l), 0.014, I, [0.08, 0.25, 0.1]);
  }
  b.box(x + 3.18, lo + 0.42, z + 0.75, 0.02, 0.26, 0.36, I, [0.08, 0.35, 0.22]);
}

/** One link of the chain tower: a glass block with a lit seam. */
export function chainBlock(seed: number, side: number) {
  const b = new Builder();
  b.tower({ x: 0, z: 0, w: 15 + side, d: 15 + side, h: CHAIN.tall, r: 1.6, seed, lit: 0.55, tint: [0.92, 0.72, 0.38] });
  b.tower({ x: 0, z: 0, w: 14.2 + side, d: 14.2 + side, y: -0.22, h: 0.16, r: 1.6, kind: GLOW, seed: 0.5, lit: 0, tint: [3, 1.7, 0.35] });
  b.box(0, -0.3, 0, 13 + side, 0.08, 13 + side, [GLOW, 0.5, 1, 0], [0.7, 0.38, 0.08]);
  return b.build();
}

/** Tower crane: the mast stands on the plot, the jib turns by itself. */
export function crane() {
  const steel: Info = [MATTE, 0, 1, 0];
  const c: RGB = [0.55, 0.36, 0.07];
  const lattice = (b: Builder, at: (f: number) => Vector3, u: Vector3, v: Vector3, n: number, r: number) => {
    const corners = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => u.clone().multiplyScalar(i).addScaledVector(v, j));
    for (let k = 0; k < n; k++) {
      const [p, q] = [at(k / n), at((k + 1) / n)];
      corners.forEach((o, i) => {
        const o2 = corners[(i + 1) % 4];
        b.bar(p.clone().add(o), q.clone().add(o), r, steel, c);
        b.bar(p.clone().add(k % 2 ? o : o2), q.clone().add(k % 2 ? o2 : o), r * 0.6, steel, c);
      });
    }
  };
  const mast = new Builder();
  lattice(mast, (f) => new Vector3(0, f * 34, 0), new Vector3(0.55, 0, 0), new Vector3(0, 0, 0.55), 22, 0.07);
  const jib = new Builder();
  lattice(jib, (f) => new Vector3(1 + f * 25, 0.6, 0), new Vector3(0, 0.42, 0), new Vector3(0, 0, 0.42), 20, 0.05);
  lattice(jib, (f) => new Vector3(-1 - f * 8, 0.6, 0), new Vector3(0, 0.3, 0), new Vector3(0, 0, 0.42), 7, 0.05);
  jib.bar(new Vector3(0, 0, 0), new Vector3(0, 5, 0), 0.12, steel, c);
  jib.bar(new Vector3(0, 5, 0), new Vector3(20, 1.1, 0), 0.03, steel, c);
  jib.bar(new Vector3(0, 5, 0), new Vector3(-8.5, 1, 0), 0.03, steel, c);
  jib.box(-7.6, -1.3, 0, 2, 1.6, 1.4, steel, [0.2, 0.2, 0.2]);
  jib.box(1, -1.4, 0.9, 1.2, 1.5, 1, steel, [0.3, 0.32, 0.33]);
  jib.bar(new Vector3(15, 0.2, 0), new Vector3(15, -17, 0), 0.025, steel, [0.05, 0.05, 0.05]);
  jib.box(15, -17.6, 0, 0.5, 0.6, 0.3, steel, c);
  jib.box(26, 0.9, 0, 0.3, 0.3, 0.3, [GLOW, 0.4, 1, 1], [5, 0.35, 0.2]);
  return { mast: mast.build(), jib: jib.build() };
}
