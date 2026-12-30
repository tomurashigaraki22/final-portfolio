// Sculpts the people at the crossing. Every garment, head of hair and shoe is its
// own smooth shape, skinned with surface nets. Run: node scripts/people.mjs
// Writes public/city/people.gz. One unit is a metre, y is up, everyone faces -z.
import { writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = (a) => Math.hypot(a[0], a[1], a[2]);
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const cone = (a, b, r1, r2, flat = 1) => (p) => {
  const q = [p[0], p[1], a[2] + (p[2] - a[2]) / flat];
  const ab = sub(b, a), ap = sub(q, a);
  const t = Math.min(1, Math.max(0, dot(ap, ab) / dot(ab, ab)));
  return (len([ap[0] - ab[0] * t, ap[1] - ab[1] * t, ap[2] - ab[2] * t]) - (r1 + (r2 - r1) * t)) * (flat < 1 ? 0.8 : 1);
};
const egg = (c, r) => (p) => {
  const q = [(p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2]];
  const k = len(q);
  return k < 1e-6 ? -Math.min(...r) : (k * (k - 1)) / len([q[0] / r[0], q[1] / r[1], q[2] / r[2]]);
};
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const unit = (a) => { const l = len(a); return [a[0] / l, a[1] / l, a[2] / l]; };
/** A cone cut flat at its far end, like a sleeve or a trouser leg. */
const tube = (a, b, r1, r2, flat = 1) => { const c = cone(a, add(b, unit(sub(b, a)), 0.02), r1, r2, flat), n = unit(sub(b, a)); return (p) => Math.max(c(p), dot(sub(p, b), n)); };
const blend = (k, parts) => (p) => { let d = 9; for (const s of parts) d = smin(d, s(p), k); return d; };
const carve = (f, g, k) => (p) => -smin(-f(p), g(p), k);
const SKIN = 0, CLOTH = 1, DENIM = 2, HAIR = 3, HARD = 4, EYE = 5, KNIT = 6;
/** f: shape, col: colour or function of position, stuff: material, step: how finely to skin it. */
const piece = (stuff, col, step, f) => ({ stuff, col: typeof col === "function" ? col : () => col, step, f });

export const PHONE = { c: [0, 1.25, -0.37], n: [0, 0.79, 0.613], u: [0, 0.613, -0.79] };
const onPhone = (x, u, n) => PHONE.c.map((c, i) => c + (i === 0 ? x : 0) + PHONE.u[i] * u + PHONE.n[i] * n);
const shade = (c, k) => c.map((x) => x * k);

function hands(skin, sides, step) {
  const out = [];
  for (const s of sides) {
    const P = (x, u, n) => onPhone(s * x, u, n);
    const f = blend(0.011, [
      tube(P(0.05, -0.075, -0.026), P(0.084, -0.155, -0.03), 0.0235, 0.0255, 1),
      egg(P(0.05, -0.05, -0.027), [0.024, 0.036, 0.021]),
      ...[0, 1, 2, 3].flatMap((i) => {
        const u = -0.046 + i * 0.0195, r = [0.0078, 0.0088, 0.0092, 0.0086][i];
        return [cone(P(0.0515, u - 0.004, -0.018), P(0.0455, u + 0.004, -0.0195), r + 0.0012, r + 0.0008), cone(P(0.0455, u + 0.004, -0.0195), P(0.026, u + 0.008, -0.0195), r + 0.0006, r), cone(P(0.026, u + 0.008, -0.0195), P(0.007, u + 0.011, -0.0155), r, r - 0.0012)];
      }),
      cone(P(0.053, -0.066, -0.014), P(0.0505, -0.034, 0.0035), 0.0135, 0.0102),
      cone(P(0.0505, -0.034, 0.0035), P(0.039, -0.013, 0.0108), 0.0104, 0.0094),
      cone(P(0.039, -0.013, 0.0108), P(0.0275, 0.002, 0.0118), 0.0094, 0.0076),
    ]);
    // Paler palms, darker knuckles.
    out.push(piece(SKIN, (p) => { const k = Math.min(1, Math.max(0, (p[1] - 1.2) * 6)); return shade(skin, 0.92 + 0.16 * k); }, step, f));
    const nail = egg(P(0.0262, 0.0045, 0.0182), [0.0047, 0.0058, 0.0022]);
    out.push(piece(EYE, shade(skin, 1.9).map((c, i) => c * [1, 0.92, 0.9][i]), step * 0.62, nail));
  }
  return out;
}

function headOf(o) {
  const { skin, hair, style, beard, bow } = o;
  const [sn, cs] = [Math.sin(bow), Math.cos(bow)];
  const u = [0, cs, -sn], fw = [0, -sn, -cs];
  const c = add(add([0, 1.505, 0.012], u, 0.118), fw, 0.012);
  // Everything below is in the head's own space: x right, y up, -z forward.
  const on = (f) => (p) => { const d = sub(p, c); return f([d[0], dot(d, u), -dot(d, fw)]); };
  const local = (p) => { const d = sub(p, c); return [d[0], dot(d, u), -dot(d, fw)]; };
  const w = o.wide ?? 1;
  const S = [-1, 1];
  let face = blend(0.03, [
    egg([0, 0.034, 0.016], [0.0725, 0.082, 0.093]),
    egg([0, -0.022, -0.026], [0.0565 * w, 0.078, 0.062]),
    cone([-0.03 * w, -0.074, -0.026], [0.03 * w, -0.074, -0.026], 0.026, 0.026),
  ]);
  face = blend(0.016, [face, egg([0, -0.099, -0.062], [0.019, 0.014, 0.016]), ...S.map((s) => egg([s * 0.042 * w, -0.02, -0.056], [0.021, 0.016, 0.02])), ...S.map((s) => egg([s * 0.038 * w, -0.046, -0.044], [0.024, 0.03, 0.028])), cone([-0.034, 0.024, -0.071], [0.034, 0.024, -0.071], 0.0098, 0.0098)]);
  for (const s of S) face = carve(face, egg([s * 0.0305, 0.0015, -0.091], [0.0175, 0.0105, 0.0135]), 0.012);
  face = blend(0.009, [face, cone([0, 0.012, -0.081], [0, -0.024, -0.0985], 0.0068, 0.0098), egg([0, -0.0285, -0.1], [0.0122, 0.0098, 0.0112]), ...S.map((s) => egg([s * 0.0132, -0.032, -0.089], [0.0082, 0.0074, 0.0095])), egg([0, -0.052, -0.08], [0.021, 0.012, 0.012])]);
  face = blend(0.005, [face, egg([0, -0.0555, -0.0885], [0.0215, 0.0058, 0.0088]), egg([0, -0.0675, -0.0865], [0.0185, 0.0068, 0.0092])]);
  for (const s of S) face = carve(face, egg([s * 0.007, -0.0385, -0.095], [0.0036, 0.0028, 0.006]), 0.003);
  const ears = S.map((s) => carve(egg([s * 0.0755, -0.002, 0.012], [0.0085, 0.0305, 0.0185]), egg([s * 0.0835, 0, 0.008], [0.0055, 0.0195, 0.0105]), 0.006));
  // Lids: a little larger than the eye, and lowered, since everyone here is reading.
  const drop = bow > 0.25 ? -0.0012 : 0.0026;
  const lids = S.map((s) => (p) => Math.max(egg([s * 0.0302, 0.0005, -0.0718], [0.0142, 0.0128, 0.0128])(p), drop - p[1] + Math.abs(p[0] - s * 0.0302) * 0.12));
  const under = S.map((s) => (p) => Math.max(egg([s * 0.0302, 0.0005, -0.0718], [0.0138, 0.0122, 0.0122])(p), p[1] + 0.0052));
  const neck = on(() => 9);
  void neck;
  const throat = blend(0.03, [tube([0, 1.53, -0.002], [0, 1.4, 0.022], 0.05, 0.057)]);
  const faceF = on(blend(0.004, [blend(0.012, [face, ...ears]), ...lids, ...under]));
  const jaw = (q) => q[1] < -0.036 - Math.max(0, 0.03 - Math.abs(q[2] + 0.02)) * 0.4 || (q[2] < -0.05 && q[1] < -0.04);
  const lip = shade([skin[0] * 1.15, skin[1] * 0.78, skin[2] * 0.85], 0.95);
  const tone = (p) => {
    const q = local(p);
    if (Math.abs(q[0]) < 0.0225 && q[1] < -0.0495 && q[1] > -0.0752 && q[2] < -0.081 && Math.hypot(q[0] / 0.0225, (q[1] + 0.062) / 0.0135) < 1) return Math.abs(q[1] + 0.0608) < 0.0016 ? shade(skin, 0.3) : lip;
    let k = 1;
    // Warmth in the cheeks and nose, shade round the eyes.
    k -= 0.12 * Math.exp(-(((Math.abs(q[0]) - 0.03) / 0.02) ** 2) - ((q[1] - 0.002) / 0.014) ** 2) * (q[2] < -0.04 ? 1 : 0);
    k += 0.12 * Math.exp(-(((Math.abs(q[0]) - 0.04) / 0.02) ** 2) - ((q[1] + 0.022) / 0.02) ** 2);
    if (beard && jaw(q) && q[2] < 0.03) k *= 0.6;
    return shade(skin, k);
  };
  const out = [piece(SKIN, tone, 0.0058, blend(0.022, [faceF, throat]))];
  for (const s of S) {
    out.push(piece(EYE, (p) => { const q = local(p); const r = Math.hypot(q[0] - s * 0.0302, q[1] + (bow > 0.25 ? 0.0042 : 0.0005)); return r < 0.0026 ? [0.004, 0.003, 0.003] : r < 0.0064 ? [0.035, 0.017, 0.009] : [0.2, 0.18, 0.165]; }, 0.0026, on(egg([s * 0.0302, 0.0005, -0.0718], [0.0118, 0.0112, 0.0116]))));
    // Brows, and lashes along the lid.
    out.push(piece(HAIR, shade(hair, 1), 0.0024, on(blend(0.004, [cone([s * 0.0135, 0.0262, -0.0858], [s * 0.031, 0.0288, -0.0832], 0.0027, 0.003), cone([s * 0.031, 0.0288, -0.0832], [s * 0.0475, 0.0222, -0.0705], 0.003, 0.0024)]))));
  }
  const curl = (n, a) => (q) => a * Math.sin(q[0] * n) * Math.sin(q[1] * n * 0.93) * Math.sin(q[2] * n * 1.07);
  // Where the hair starts: high on the forehead, down past the ears, low at the neck.
  const line = (q) => (q[2] < -0.03 ? 0.064 : q[2] < 0.012 ? 0.064 - ((q[2] + 0.03) / 0.042) * 0.056 : 0.008 - ((q[2] - 0.012) / 0.06) * 0.075);
  const scalp = (grow, bump) => (q) => Math.max(egg([0, 0.036, 0.018], [0.0725 + grow, 0.082 + grow, 0.093 + grow])(q) + (bump ? bump(q) : 0), (line(q) - q[1]) * 0.7);
  if (beard) out.push(piece(HAIR, hair, 0.0048, on((q) => Math.max(face(q) - 0.0035 + curl(900, 0.0016)(q), 0.7 * (q[1] + 0.045 + Math.max(0, Math.abs(q[0]) - 0.04) * -1.2), q[2] - 0.012, 0.006 - Math.hypot(q[0] / 1.6, q[1] + 0.0615) + 0.006, -(q[1] + 0.125)))));
  if (style === "fade") {
    out.push(piece(HAIR, (p) => { const q = local(p); return shade(hair, q[1] > 0.045 ? 1 : 1.9); }, 0.0056, on(scalp(0.0055, curl(620, 0.0022)))));
    out.push(piece(HAIR, hair, 0.0056, on((q) => Math.max(egg([0, 0.05, 0.012], [0.071, 0.086, 0.088])(q) + curl(520, 0.004)(q), 0.052 - q[1]))));
  }
  if (style === "afro") out.push(piece(HAIR, hair, 0.0075, on((q) => -smin(-(egg([0, 0.062, 0.028], [0.123, 0.113, 0.117])(q) + curl(330, 0.006)(q) + curl(150, 0.004)(q)), egg([0, -0.045, -0.1], [0.078, 0.112, 0.098])(q), 0.012))));
  if (style === "braids" || style === "bun") {
    // Cornrows over the scalp, then each braid falls or is gathered up.
    out.push(piece(HAIR, hair, 0.0058, on((q) => scalp(0.006, (r) => 0.0035 * Math.cos(Math.atan2(r[0], r[1] + 0.02) * 21))(q))));
    if (style === "bun") {
      out.push(piece(HAIR, hair, 0.0062, on((q) => { const d = [q[0], q[1] - 0.135, q[2] - 0.055]; const a = Math.atan2(d[1], d[0]); return blend(0.01, [egg([0, 0.135, 0.055], [0.048, 0.04, 0.046]), cone([0, 0.095, 0.045], [0, 0.125, 0.052], 0.032, 0.03)])(q) + 0.0045 * Math.sin(a * 3 + d[2] * 130); })));
    } else {
      const falls = [];
      for (let i = 0; i < 15; i++) {
        const a = ((i - 7) / 7) * 1.75, r = 0.079;
        const top = add(add(add(c, u, 0.012 - Math.abs(a) * 0.004), [Math.sin(a) * r, 0, 0]), fw, -0.016 - Math.cos(a) * 0.09);
        const mid = [Math.sin(a) * 0.092, 1.43, 0.1 + Math.cos(a) * 0.022 - Math.abs(a) * 0.03];
        const end = [Math.sin(a) * 0.1, 1.2 + (i % 3) * 0.018, 0.128 + Math.cos(a) * 0.012 - Math.abs(a) * 0.038];
        falls.push([top, mid], [mid, end]);
      }
      const f = falls.map(([a, b]) => cone(a, b, 0.0082, 0.0066));
      out.push(piece(HAIR, hair, 0.0058, (p) => { let d = 9; for (const g of f) d = Math.min(d, g(p)); return d - 0.0016 * Math.sin(p[1] * 520); }));
    }
  }
  if (style === "cap") {
    out.push(piece(HAIR, shade([0.012, 0.01, 0.01], 1.6), 0.006, on(scalp(0.004))));
    out.push(piece(CLOTH, o.cap, 0.0058, on((q) => Math.max(egg([0, 0.05, 0.014], [0.0835, 0.082, 0.1])(q) - 0.0012 * Math.max(0, Math.cos(Math.atan2(q[0], q[2] - 0.014) * 3) ** 40), 0.047 + q[2] * 0.12 - q[1]))));
    out.push(piece(CLOTH, shade(o.cap, 0.8), 0.0045, on((q) => Math.max(Math.abs(q[1] - 0.047 + (q[2] + 0.08) * -0.18 + q[0] * q[0] * 3.2) - 0.0032, Math.hypot(q[0] / 0.076, (q[2] + 0.072) / 0.082) * 0.076 - 0.076, q[2] + 0.055))));
    out.push(piece(CLOTH, shade(o.cap, 0.7), 0.004, on(egg([0, 0.132, 0.014], [0.008, 0.004, 0.008]))));
  }
  if (style === "hood") {
    out.push(piece(HAIR, hair, 0.0065, on(scalp(0.005, curl(620, 0.002)))));
    const shell = blend(0.04, [on(egg([0, 0.036, 0.022], [0.11, 0.127, 0.124])), cone([0, 1.43, 0.035], [0, 1.5, 0.03], 0.108, 0.1, 0.85)]);
    const hole = blend(0.012, [on(egg([0, 0.008, -0.1], [0.079, 0.108, 0.105])), on(egg([0, 0.028, 0.012], [0.092, 0.108, 0.108]))]);
    out.push(piece(CLOTH, o.top, 0.0085, carve(shell, hole, 0.006)));
  }
  return out;
}

function person(o) {
  const { skin, top, legs, shoe, style, long = false, one = false, walk = 0, knit = false } = o;
  const g = headOf(o);
  const S = [-1, 1];
  // Trousers, straight to a hem over the shoe.
  const legF = [];
  for (const s of S) {
    const st = s * walk;
    const hip = [s * 0.079, 0.9, 0.004], knee = [s * 0.089, 0.5, -0.012 - Math.abs(st) * 0.06 - st * 0.1], foot = [s * 0.093, 0.075 + Math.max(0, -st) * 0.07, 0.012 - st * 0.27];
    legF.push(blend(0.035, [cone(hip, knee, 0.08, 0.063), tube(knee, foot, 0.063, 0.06)]));
    const F = add(foot, [0, -0.075, 0]);
    const last = (r, y0) => (p) => { const q = sub(p, F); const z = q[2] + 0.055; const half = 0.139, wd = (z < 0 ? 0.047 : 0.039 + 0.0) * r; const k = Math.hypot(q[0] / wd, Math.max(0, Math.abs(z) - (half - 0.047)) / 0.047) - 1; return Math.max(k * 0.036, y0(q)); };
    const lace = (q) => q[1] - (q[2] < -0.02 ? 0.052 + (q[2] + 0.02) * 0.17 : 0.052 + (q[2] + 0.02) * 0.75);
    g.push(piece(HARD, o.sole ?? [0.5, 0.49, 0.46], 0.0085, last(1.06, (q) => Math.abs(q[1] - 0.013) - 0.013)));
    g.push(piece(HARD, shoe, 0.0085, blend(0.012, [last(1, (q) => Math.max(lace(q), 0.01 - q[1])), tube(add(F, [0, 0.03, 0.03]), add(F, [0, 0.092, 0.024]), 0.036, 0.034)])));
  }
  const seat = egg([0, 0.93, 0.004], [0.142, 0.105, 0.09]);
  g.push(piece(DENIM, legs, 0.0135, blend(0.03, [(p) => Math.min(legF[0](p), legF[1](p)), seat])));

  // The torso first, then what is worn on it.
  const hem = long ? 0.62 : knit ? 0.87 : 0.9;
  const torso = blend(0.06, [
    ...(long ? [cone([0, 1.0, 0.006], [0, 0.74, 0.008], 0.166, 0.184, 0.74)] : []),
    tube([0, 1.12, 0.004], [0, hem, 0.008], 0.142, long ? 0.196 : 0.152, long ? 0.76 : 0.7),
    cone([0, 1.12, 0.004], [0, 1.3, 0.006], 0.142, 0.158, 0.7),
    cone([-0.075, 1.29, -0.002], [0.075, 1.29, -0.002], 0.098, 0.098, 0.86),
    cone([-0.135, 1.383, 0.008], [0.135, 1.383, 0.008], 0.05, 0.05),
    cone([-0.06, 1.425, 0.012], [0.06, 1.425, 0.012], 0.042, 0.042),
  ]);
  const cutHem = (p) => Math.max(torso(p), hem - p[1]);
  const lh = PHONE.c;
  const sides = one ? [1] : S;
  const arms = [], cuffs = [];
  for (const s of S) {
    const sh = [s * 0.163, 1.378, 0.008];
    let e, w;
    if (sides.includes(s)) {
      e = [s * 0.226, 1.112, -0.012];
      w = [lh[0] + s * 0.086, lh[1] - 0.106, lh[2] + 0.108];
    } else {
      e = [s * 0.212, 1.11, 0.022 + walk * s * 0.1];
      w = [s * 0.212, 0.885, -0.045 + walk * s * 0.2];
      const n = unit(sub(w, e));
      const at = (d, x = 0, z = 0) => add(add(w, n, d), [x, 0, z]);
      // A hand at rest: fingers loosely curled.
      g.push(piece(SKIN, skin, 0.0062, blend(0.011, [cone(at(-0.01), at(0.045), 0.021, 0.026), ...[0, 1, 2, 3].flatMap((i) => [cone(at(0.055, 0, -0.024 + i * 0.0155), at(0.095, -s * 0.006, -0.026 + i * 0.0155), 0.0088, 0.0082), cone(at(0.095, -s * 0.006, -0.026 + i * 0.0155), at(0.122, -s * 0.024, -0.026 + i * 0.015), 0.0082, 0.0068)]), cone(at(0.02, -s * 0.008, -0.026), at(0.075, -s * 0.02, -0.044), 0.0115, 0.0085)])));
    }
    const n = unit(sub(w, e));
    // Cloth bunches at the elbow and above the cuff.
    const bunch = (p) => { const d = len(sub(p, e)), k = dot(sub(p, w), n); return 0.0042 * Math.sin(d * 150 + p[0] * 40) * Math.exp(-(((d - 0.055) / 0.045) ** 2)) + 0.0034 * Math.sin(k * 190) * Math.exp(-(((k + 0.05) / 0.035) ** 2)); };
    const arm = blend(0.03, [cone(sh, e, 0.058, 0.049), tube(e, w, 0.049, 0.037)]);
    arms.push((p) => arm(p) + bunch(p));
    cuffs.push(carve(tube(add(w, n, -0.034), add(w, n, 0.006), 0.0385, 0.0365), cone(add(w, n, -0.05), add(w, n, 0.05), 0.029, 0.029), 0.002));
  }
  const drape = (p) => 0.0055 * Math.sin(p[1] * 46 + Math.sin(p[0] * 24 + p[2] * 11) * 1.5) * Math.exp(-(((p[1] - hem - 0.14) / 0.13) ** 2)) + (long && p[1] < 1 ? 0.006 * Math.sin(Math.atan2(p[0], p[2]) * 9) * (1 - p[1]) * 2 : 0);
  let coat = blend(0.032, [cutHem, ...arms]);
  const plain = coat;
  coat = (p) => {
    let d = plain(p) + drape(p);
    // Seams: down the back, across the yoke, and the open front.
    if (Math.abs(p[0]) < 0.17 && !knit) {
      if (p[2] > 0.05) d += 0.0035 * Math.exp(-((p[0] / 0.005) ** 2)) + 0.003 * Math.exp(-(((p[1] - 1.315 + p[0] * p[0] * 1.6) / 0.006) ** 2));
      if (p[2] < -0.03) d += 0.006 * Math.exp(-((p[0] / 0.007) ** 2));
    }
    return d;
  };
  const step = o.hero ? 0.0095 : 0.0125;
  g.push(piece(knit ? KNIT : CLOTH, top, step, (p) => Math.max(coat(p), hem - p[1])));
  for (const c of cuffs) g.push(piece(KNIT, shade(top, 0.62), 0.0068, c));
  if (!long) g.push(piece(KNIT, shade(top, 0.62), 0.0095, (p) => Math.max(torso(p) - 0.007, Math.abs(p[1] - hem - 0.012) - 0.032)));
  if (!knit) {
    // Zip or buttons, pockets with a welt.
    const front = (p) => torso(p) - 0.0035;
    if (long) for (let i = 0; i < 5; i++) g.push(piece(HARD, [0.02, 0.014, 0.01], 0.0042, (p) => Math.max(Math.hypot(p[0] - 0.022, p[1] - (0.82 + i * 0.12)) - 0.0105, Math.abs(torso(p) - 0.003) - 0.0035, p[2])));
    else g.push(piece(HARD, [0.13, 0.13, 0.125], 0.0036, (p) => Math.max(Math.abs(p[0]) - 0.0045, front(p), p[2] + 0.03, 0.9 - p[1], p[1] - 1.41)));
    for (const s of S) g.push(piece(CLOTH, shade(top, 0.55), 0.0055, (p) => { const x = p[0] - s * 0.105, y = p[1] - (long ? 0.95 : 1.01); return Math.max(Math.abs(x + s * y * 0.35) - 0.0065, Math.abs(y) - 0.062, torso(p) - 0.0055, p[2] + 0.01); }));
  }
  // Collar, and a shirt under it.
  if (style !== "hood" && !o.scarf) {
    const ring = (r, h) => (p) => { const y = p[1] - 1.448 - (p[2] < 0 ? p[2] * 0.42 : p[2] * 0.12); return Math.max(Math.abs(Math.hypot(p[0], (p[2] - 0.014) / 1.02) - r + y * 0.12) - 0.006, Math.abs(y) - h); };
    g.push(piece(CLOTH, o.shirt ?? [0.3, 0.29, 0.27], 0.006, ring(0.0625, 0.02)));
    g.push(piece(knit ? KNIT : CLOTH, shade(top, 0.75), 0.006, knit ? ring(0.0695, 0.018) : (p) => Math.max(ring(0.0735, 0.032)(p), p[2] < -0.02 ? 0.016 - Math.abs(p[0]) : -9)));
  }
  if (o.scarf) {
    const wrap = (y, r, t) => (p) => { const a = Math.atan2(p[0], p[2]); const q = [Math.hypot(p[0], p[2] - 0.004) - r, p[1] - y - 0.012 * Math.cos(a + t)]; return Math.hypot(q[0], q[1] * 0.72) - 0.0235 - 0.003 * Math.sin(a * 11 + p[1] * 60); };
    g.push(piece(KNIT, o.scarf, 0.0085, blend(0.008, [wrap(1.435, 0.079, 0), wrap(1.472, 0.069, 2)])));
    g.push(piece(KNIT, shade(o.scarf, 0.9), 0.0085, (p) => Math.max(cone([0.05, 1.42, -0.098], [0.058, 1.17, -0.14], 0.034, 0.038, 0.55)(p) + 0.003 * Math.sin(p[0] * 190), 1.18 - p[1])));
  }
  if (o.bag) {
    const box = (p) => { const q = [Math.abs(p[0]) - 0.098, Math.abs(p[1] - 1.17) - 0.15, Math.abs(p[2] - 0.187) - 0.045]; return len(q.map((x) => Math.max(x, 0))) + Math.min(Math.max(...q), 0) - 0.034; };
    g.push(piece(CLOTH, o.bag, 0.0105, (p) => box(p) + 0.004 * Math.exp(-(((p[1] - 1.22) / 0.006) ** 2))));
    const pouch = (p) => { const q = [Math.abs(p[0]) - 0.074, Math.abs(p[1] - 1.095) - 0.055, Math.abs(p[2] - 0.268) - 0.012]; return len(q.map((x) => Math.max(x, 0))) + Math.min(Math.max(...q), 0) - 0.018; };
    g.push(piece(CLOTH, shade(o.bag, 0.8), 0.0085, pouch));
    for (const s of S) g.push(piece(CLOTH, shade(o.bag, 0.6), 0.0078, (p) => Math.max(Math.abs(p[0] - s * 0.098) - 0.018, Math.abs(torso(p) - 0.004) - 0.006, 1.05 - p[1], p[2] - 0.13)));
    g.push(piece(CLOTH, shade(o.bag, 0.5), 0.005, (p) => { const y = p[1] - 1.355, x = p[0]; return Math.hypot(Math.hypot(x, y * 1.1) - 0.03, p[2] - 0.165) - 0.0055; }));
  }
  g.push(...hands(skin, sides, o.hero ? 0.0034 : 0.0056));
  return g;
}

function skinIt(one, all, near) {
  const { f, step } = one;
  // Find the piece first, so only the air around it is searched finely.
  const C = 0.03;
  const lo = [9, 9, 9], hi = [-9, -9, -9];
  for (let z = -0.56; z < 0.5; z += C) for (let y = -0.03; y < 1.95; y += C) for (let x = -0.45; x < 0.46; x += C) if (f([x, y, z]) < C * 1.3) [x, y, z].forEach((v, a) => { lo[a] = Math.min(lo[a], v - C * 1.2); hi[a] = Math.max(hi[a], v + C * 1.2); });
  if (lo[0] > 8) return null;
  const [nx, ny, nz] = lo.map((l, i) => Math.ceil((hi[i] - l) / step) + 2);
  const F = new Float32Array(nx * ny * nz);
  const B = 5;
  for (let z = 0; z < nz; z += B) for (let y = 0; y < ny; y += B) for (let x = 0; x < nx; x += B) {
    const m = f([lo[0] + (x + B / 2) * step, lo[1] + (y + B / 2) * step, lo[2] + (z + B / 2) * step]);
    const skip = Math.abs(m) > step * B * 2.4 + 0.004;
    for (let k = z; k < Math.min(nz, z + B); k++) for (let j = y; j < Math.min(ny, y + B); j++) for (let i = x; i < Math.min(nx, x + B); i++) F[i + nx * (j + ny * k)] = skip ? m : f([lo[0] + i * step, lo[1] + j * step, lo[2] + k * step]);
  }
  const at = new Int32Array(nx * ny * nz).fill(-1);
  const V = [], quads = [];
  const id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let c = 0, sx = 0, sy = 0, sz = 0;
    const v = [];
    for (let q = 0; q < 8; q++) v.push(F[id(i + (q & 1), j + ((q >> 1) & 1), k + (q >> 2))]);
    for (let a = 0; a < 8; a++) for (const b of [a | 1, a | 2, a | 4]) if (b !== a && v[a] < 0 !== v[b] < 0) {
      const t = v[a] / (v[a] - v[b]);
      sx += (a & 1) + ((b & 1) - (a & 1)) * t; sy += ((a >> 1) & 1) + (((b >> 1) & 1) - ((a >> 1) & 1)) * t; sz += (a >> 2) + ((b >> 2) - (a >> 2)) * t; c++;
    }
    if (c) { at[id(i, j, k)] = V.length; V.push([lo[0] + (i + sx / c) * step, lo[1] + (j + sy / c) * step, lo[2] + (k + sz / c) * step]); }
  }
  // Skip what can never be seen: skin under a sleeve, say.
  const others = all.filter((g) => g !== one);
  const buried = V.map((p) => others.some((g) => g.f(p) < -Math.max(0.011, step * 1.3)));
  const St = [1, nx, nx * ny];
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const o = id(i, j, k);
    for (let a = 0; a < 3; a++) {
      const q = o + St[a];
      if (F[o] < 0 === F[q] < 0) continue;
      const u = St[(a + 1) % 3], w = St[(a + 2) % 3];
      const quad = [at[o], at[o - u], at[o - u - w], at[o - w]];
      if (quad.some((x) => x < 0) || quad.every((x) => buried[x])) continue;
      if (F[o] < 0) quad.reverse();
      quads.push(quad);
    }
  }
  const used = new Map();
  quads.forEach((q) => q.forEach((v, k) => { if (!used.has(v)) used.set(v, used.size); q[k] = used.get(v); }));
  const e = Math.min(step * 0.6, 0.003);
  const verts = [...used.keys()].map((v) => {
    const p = V[v];
    const nn = [0, 1, 2].map((a) => { const q = [...p], r = [...p]; q[a] += e; r[a] -= e; return f(q) - f(r); });
    const l = len(nn) || 1;
    const N = nn.map((x) => x / l);
    let ao = 1;
    for (const h of near) { let d = 9; const at2 = add(p, N, h); for (const g of all) d = Math.min(d, g.f(at2)); ao -= Math.max(0, h - d) * 2.1; }
    return { p, N, col: one.col(p), stuff: one.stuff, ao: Math.min(1, Math.max(0.1, ao)) };
  });
  let agree = 0;
  for (const [a, b, c] of quads.slice(0, 900)) {
    const [A, B2, C2] = [verts[a].p, verts[b].p, verts[c].p];
    const u = sub(B2, A), w = sub(C2, A);
    agree += dot([u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], verts[a].N) > 0 ? 1 : -1;
  }
  if (agree < 0) quads.forEach((q) => q.reverse());
  return { verts, quads };
}

const deep = [0.082, 0.042, 0.027], brown = [0.15, 0.079, 0.05], tan = [0.24, 0.14, 0.094], black = [0.009, 0.008, 0.008];
const CAST = [
  { hero: true, skin: brown, hair: black, style: "fade", beard: true, bow: 0.44, top: [0.03, 0.055, 0.043], legs: [0.02, 0.026, 0.042], shoe: [0.34, 0.33, 0.31], shirt: [0.36, 0.35, 0.33] },
  { skin: deep, hair: black, style: "afro", bow: 0.4, top: [0.2, 0.115, 0.05], legs: [0.014, 0.014, 0.016], shoe: [0.03, 0.02, 0.014], sole: [0.02, 0.018, 0.016], long: true, scarf: [0.27, 0.25, 0.21], wide: 0.94 },
  { skin: tan, hair: [0.014, 0.009, 0.007], style: "braids", bow: 0.42, top: [0.23, 0.215, 0.185], legs: [0.035, 0.052, 0.085], shoe: [0.3, 0.29, 0.27], one: true, knit: true, wide: 0.93 },
  { skin: deep, hair: black, style: "cap", cap: [0.13, 0.026, 0.02], beard: true, bow: 0.4, top: [0.03, 0.036, 0.05], legs: [0.085, 0.072, 0.052], shoe: [0.05, 0.05, 0.05], bag: [0.055, 0.05, 0.042] },
  { skin: brown, hair: black, style: "bun", bow: 0.12, top: [0.14, 0.03, 0.028], legs: [0.014, 0.014, 0.017], shoe: [0.02, 0.018, 0.018], sole: [0.02, 0.02, 0.02], long: true, one: true, walk: 0.8, wide: 0.93 },
  { skin: brown, hair: black, style: "hood", bow: 0.42, top: [0.085, 0.09, 0.092], legs: [0.022, 0.024, 0.03], shoe: [0.32, 0.31, 0.29], one: true },
];
const t0 = Date.now();
const only = process.argv[2] ? process.argv[2].split(",").map(Number) : CAST.map((_, i) => i);
const { Worker, isMainThread, parentPort, workerData } = await import("node:worker_threads");
if (!isMainThread) {
  const all = person(CAST[workerData]);
  // Only the one we walk up to needs the finest skin.
  if (!CAST[workerData].hero) for (const g of all) g.step *= 1.2;
  const verts = [], quads = [];
  for (const g of all) {
    const m = skinIt(g, all, [0.012, 0.035, 0.09]);
    if (!m) continue;
    const base = verts.length;
    for (const v of m.verts) verts.push(v);
    for (const q of m.quads) quads.push(q.map((x) => x + base));
  }
  const v = verts.length;
  // Differences, zigzagged, low bytes then high bytes: gzip shrinks that best.
  const plane = (n, get) => {
    const out = Buffer.alloc(n * 2);
    let was = 0;
    for (let i = 0; i < n; i++) { const x = get(i), d = x - was; was = x; const z = d < 0 ? -2 * d - 1 : 2 * d; if (z > 65535) throw new Error("jump too big"); out[i] = z & 255; out[n + i] = z >> 8; }
    return out;
  };
  const small = (get) => { const a = Buffer.alloc(v); let was = 0; for (let i = 0; i < v; i++) { const n = get(verts[i]) & 255; a[i] = n - was; was = n; } return a; };
  const coarse = (x, k) => Math.max(-127, Math.min(255, Math.round(x / k) * k));
  const n = quads.length;
  parentPort.postMessage({ v, q: n, data: Buffer.concat([
    ...[0, 1, 2].map((a) => plane(v, (i) => Math.round(verts[i].p[a] * 4000))),
    ...[0, 1, 2].map((a) => small((x) => Math.round(x.N[a] * 31) * 4)),
    ...[0, 1, 2].map((a) => small((x) => coarse(Math.sqrt(Math.min(1, x.col[a])) * 255, 3))),
    small((x) => Math.round(x.ao * 25) * 10), small((x) => x.stuff),
    plane(n, (i) => quads[i][0]), ...[1, 2, 3].map((k) => plane(n, (i) => quads[i][k] - quads[i][0])),
  ]) });
} else {
  const made = await Promise.all(CAST.map((_, i) => (only.includes(i) ? i : only[0])).map((i) => new Promise((ok, no) => new Worker(new URL(import.meta.url), { workerData: i }).on("message", ok).on("error", no))));
  const raw = Buffer.concat([Buffer.from(new Uint32Array([made.length, ...made.flatMap((m) => [m.v, m.q])]).buffer), ...made.map((m) => Buffer.from(m.data))]);
  const gz = gzipSync(raw, { level: 9 });
  writeFileSync(new URL("../public/city/people.gz", import.meta.url), gz);
  console.log(made.map((m) => `${m.v}v ${m.q * 2}t`).join(" | "), (gz.length / 1024).toFixed(0), "KB", Date.now() - t0, "ms");
}
