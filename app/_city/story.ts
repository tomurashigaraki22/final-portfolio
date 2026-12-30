import { Vector3, type Vector3Tuple } from "three";

/**
 * The film, one shot per section of the page. `at` and `to` are where the
 * camera starts and ends while the words are up; it travels between shots.
 * `shift` moves the subject out from behind the words, as a share of the screen.
 */
export type Shot = {
  id: string;
  at: Vector3Tuple; to?: Vector3Tuple;
  look: Vector3Tuple; lookTo?: Vector3Tuple;
  focus?: Vector3Tuple;
  fov: number;
  /** Lens opening: 0 keeps everything sharp. */
  open: number;
  shift?: number;
  /** How high the camera climbs on its way to the next shot. */
  lift?: number;
  /** Above 1: pull away slowly at first, or settle slowly at the end. For shots inches from something. */
  leave?: number;
  land?: number;
  /** Extra width of view on a phone held upright. */
  tall?: number;
  /** Phone only: other places to stand. */
  phone?: Partial<Pick<Shot, "at" | "to" | "look" | "lookTo" | "fov">>;
};

/** The crossing. People are built in metres; a floor of the city is 3.3 of them. */
export const METRE = 1 / 3.3;
export const HERO: Vector3Tuple = [-23.4, 0, -127.95];
const by = (x: number, y: number, z: number): Vector3Tuple => [HERO[0] + x * METRE, HERO[1] + y * METRE, HERO[2] + z * METRE];

export const SHOTS: Shot[] = [
  { id: "city", at: [-30, 33, 88], to: [-18, 38, 78], look: [4, 53, -48], fov: 42, open: 0.12, shift: 0.17, tall: 12, focus: [0, 88, -46] },
  { id: "window", at: [35.2, 26.9, 2.7], to: [36.6, 26.72, 2.1], look: [42.1, 26.5, 1], fov: 34, open: 0.5, shift: 0.17, tall: 10, focus: [42.4, 26.5, 1], phone: { at: [30.6, 27.3, 2.6], to: [32.4, 27, 2.1], look: [41.5, 26.4, 1.05] } },
  { id: "dark", at: [34.4, 27.1, 3.6], to: [31, 27.6, 5.2], look: [42.1, 26.5, 1], fov: 34, open: 0.5, shift: 0.17, tall: 10, focus: [41.5, 26.5, 1], phone: { at: [30.4, 27.4, 3], to: [27.5, 27.9, 3.8], look: [41.5, 26.4, 1.05] } },
  { id: "owl", at: [9, 82, -10], to: [6, 84.5, -18], look: [0, 90, -46], fov: 40, open: 0.5, shift: 0.2, tall: 20, focus: [0, 90, -46] },
  { id: "found", at: [-50, 88, 34], to: [-46, 86, 30], look: [14, 60, -20], fov: 47, open: 0.1, shift: 0.02, tall: 20, focus: [10, 70, -30], phone: { at: [-72, 108, 70], to: [-68, 106, 66], look: [8, 72, -10] } },
  { id: "fix", at: [34.6, 26.85, 0.3], to: [36, 26.7, 0.6], look: [42.2, 26.5, 1.05], fov: 33, open: 0.5, shift: 0.17, tall: 10, focus: [42.4, 26.5, 1], phone: { at: [30.8, 27.2, -0.4], to: [32.4, 27, 0], look: [41.5, 26.4, 1.05] } },
  { id: "chain", at: [-24, 14, -22], to: [-30, 30, -20], look: [-72, 30, -72], lookTo: [-72, 44, -72], fov: 46, open: 0.3, shift: 0.18, tall: 16, focus: [-72, 34, -72], lift: 80, land: 2 },
  { id: "wallet", at: by(1.5, 1.35, 3.9), to: by(0.78, 1.92, 0.95), look: by(0.35, 1.66, -0.4), lookTo: by(0.02, 1.3, -0.4), fov: 32, open: 0.42, shift: 0.33, tall: 12, lift: 0.1 },
  // In past the right cheek, never through it.
  { id: "phone", at: by(0.22, 1.58, -0.16), to: by(0.045, 1.53, -0.19), look: by(0, 1.25, -0.37), fov: 37, open: 0.3, shift: 0.2, tall: 8, lift: 10, leave: 2.2 },
  { id: "worldstreet", at: [26, 30, -130], to: [29, 32, -131], look: [24, 32, -168], fov: 40, open: 0.42, shift: 0.18, tall: 18, focus: [24, 32, -161], lift: 4 },
  { id: "tsion", at: [74, 27, -130], to: [77, 28, -131], look: [72, 28, -168], fov: 40, open: 0.42, shift: 0.18, tall: 18, focus: [72, 28, -161], lift: 112 },
  { id: "shops", at: [-134, 2.1, 108.6], to: [-72, 2.1, 108.6], look: [-129.5, 1.15, 98], lookTo: [-75, 1.15, 98], fov: 40, open: 0.42, shift: -0.06, tall: 8, lift: 14 },
  { id: "morning", at: [66, 60, 122], to: [56, 66, 128], look: [-8, 40, -40], fov: 40, open: 0.08, shift: 0.14, tall: 14, focus: [0, 50, -40], lift: 20 },
  { id: "plot", at: [8, 17, 60], to: [4, 15, 57], look: [-22, 11, 22], fov: 44, open: 0.3, shift: 0.17, tall: 16, focus: [-24, 6, 24] },
];
export const shot = (id: string) => SHOTS.findIndex((s) => s.id === id);

const clamp = (v: number) => Math.min(1, Math.max(0, v));
const ease = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const a3 = new Vector3();
const b3 = new Vector3();
const place = (k: number, upright: boolean) => {
  const s = SHOTS[k];
  const o = upright && s.phone ? { ...s, ...s.phone } : s;
  return { ...o, to: o.to ?? o.at, lookTo: o.lookTo ?? o.look, fov: o.fov + (upright ? (o.tall ?? 0) : 0) };
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Where the camera is at any point of the story. */
export function cameraAt(t: number, upright: boolean, pos: Vector3, look: Vector3) {
  const n = SHOTS.length;
  const i = Math.min(n - 1, Math.floor(t));
  const f = t - i;
  const a = place(i, upright);
  const b = place(Math.min(n - 1, i + 1), upright);
  // Hold while the words are up, then travel.
  const hold = clamp(f / 0.62);
  const go = i === n - 1 ? 0 : ease(0.5, 1, f);
  pos.fromArray(a.at).lerp(a3.fromArray(a.to), hold);
  look.fromArray(a.look).lerp(a3.fromArray(a.lookTo), hold);
  const spot = (s: typeof a, h: number) => (s.focus ? b3.fromArray(s.focus) : b3.fromArray(s.look).lerp(a3.fromArray(s.lookTo), h));
  if (go > 0) {
    // Turn like a head does: from one bearing to the next, not towards a moving point.
    look.sub(pos);
    const next = b3.fromArray(b.look).sub(a3.fromArray(b.at));
    const [d1, d2] = [look.length(), next.length()];
    const [y1, y2] = [Math.atan2(look.x, look.z), Math.atan2(next.x, next.z)];
    const turn = Math.atan2(Math.sin(y2 - y1), Math.cos(y2 - y1));
    const lift = a.lift ?? 0;
    const move = 1 - (1 - go ** (a.leave ?? 1)) ** (a.land ?? 1);
    const arc = Math.sin(move * Math.PI);
    const yaw = y1 + turn * go;
    const pitch = mix(Math.asin(look.y / d1), Math.asin(next.y / d2), go) - arc * Math.min(0.5, lift * 0.0055);
    const reach = d1 * (d2 / d1) ** go;
    pos.lerp(a3.fromArray(b.at), move);
    pos.y += arc ** 0.8 * lift;
    look.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(reach).add(pos);
  }
  const focus = pos.distanceTo(spot(a, hold)) ** (1 - go) * pos.distanceTo(spot(b, 0)) ** go;
  return { focus, open: mix(a.open, b.open, go) * (1 - 0.5 * Math.sin(go * Math.PI)), fov: mix(a.fov, b.fov, go), shift: mix(a.shift ?? 0, b.shift ?? 0, go) };
}
