/** Everything the city is made of, lit by one key light: the moon, then the sun. */
const COMMON = /* glsl */ `
precision highp float;
precision highp sampler2DShadow;
uniform float uTime, uNight, uStars;
uniform vec3 uKeyDir, uKeyCol, uZenith, uHorizon, uFog;

float hash(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
float hash3(vec3 p) { p = fract(p * .1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
// Folded, not wrapped, so rounding can never flip a corner from dark to light.
float corner(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return abs(fract((q.x + q.y) * q.z) * 2. - 1.); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f);
  return mix(mix(corner(i), corner(i + vec2(1, 0)), f.x), mix(corner(i + vec2(0, 1)), corner(i + 1.), f.x), f.y);
}
float fbm(vec2 p) { float a = .5, s = 0.; for (int i = 0; i < 5; i++) { s += a * noise(p); p = p * 2.03 + 17.; a *= .5; } return s; }

vec3 sky(vec3 d) {
  float h = max(d.y, 0.);
  vec3 c = mix(uHorizon, uZenith, 1. - exp(-h * mix(6.5, 4.2, uNight)));
  float s = max(dot(d, uKeyDir), 0.);
  c += uKeyCol * (.045 * pow(s, 6.) + .10 * pow(s, 60.));
  c += uKeyCol * mix(9., 1.4, uNight) * smoothstep(mix(.9994, .99975, uNight), .99985, s);
  vec2 q = d.xz / (h + .16);
  float cl = smoothstep(.44, .9, fbm(q * 1.15 + vec2(uTime * .004, 0.)));
  c = mix(c, uHorizon * 1.05 + uKeyCol * (.03 + .12 * pow(s, 4.)), cl * mix(.32, .55, uNight) * smoothstep(.02, .3, h));
  if (uStars > .01) {
    vec3 g = floor(d * 150.);
    vec3 at = g + .25 + .5 * vec3(hash3(g + 1.), hash3(g + 2.), hash3(g + 3.));
    float st = step(.988, hash3(g)) * smoothstep(.24, .0, length(d * 150. - at)) * smoothstep(.06, .4, h);
    c += st * uStars * (1. - cl) * vec3(.8, .92, 1.) * (.5 + 2.6 * pow(hash3(g + 9.), 4.));
  }
  return c;
}
`;

export const skyVert = /* glsl */ `
out vec3 vDir;
void main() {
  vDir = position;
  vec4 p = projectionMatrix * mat4(mat3(viewMatrix)) * vec4(position, 1.);
  gl_Position = p.xyww;
}`;
export const skyFrag = /* glsl */ `${COMMON}
in vec3 vDir;
out vec4 o;
void main() { o = vec4(sky(normalize(vDir)), 1.); }`;

export const depthVert = /* glsl */ `void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
export const depthFrag = /* glsl */ `precision highp float; out vec4 o; void main() { o = vec4(1.); }`;

export const cityVert = /* glsl */ `
#ifdef PERSON
in vec4 skin;
in float stuff;
out vec3 vObj;
flat out float vStuff;
#else
in vec4 info;
in vec3 tint;
#endif
#ifdef CARS
in vec4 lane;
uniform float uTime;
#endif
out vec3 vPos, vNor, vTint;
out vec2 vUv;
flat out vec4 vInfo;
void main() {
  vec3 p = position;
  vec3 n = normal;
#ifdef CARS
  // lane: fixed coordinate, start, speed (signed), 0 = north to south or 1 = east to west
  float run = mod(lane.y + uTime * lane.z + 300., 600.) - 300.;
  float s = sign(lane.z);
  p.xz *= s; n.xz *= s;
  if (lane.w > .5) { p = vec3(p.z, p.y, -p.x); n = vec3(n.z, n.y, -n.x); p += vec3(run, 0., lane.x); }
  else p += vec3(lane.x, 0., run - 50.);
#endif
  vec4 w = modelMatrix * vec4(p, 1.);
  vPos = w.xyz;
  vNor = mat3(modelMatrix) * n;
#ifdef PERSON
  vUv = vec2(skin.a, 0.); vInfo = vec4(8., 0., 0., 0.); vTint = skin.rgb * skin.rgb; vObj = position; vStuff = stuff;
#else
  vUv = uv; vInfo = info; vTint = tint;
#endif
#ifdef CARS
  gl_Position = projectionMatrix * viewMatrix * w;
#else
  // Straight to the camera: going through city coordinates loses the millimetres.
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.);
#endif
}`;

export const cityFrag = /* glsl */ `${COMMON}
in vec3 vPos, vNor, vTint;
in vec2 vUv;
flat in vec4 vInfo;
out vec4 o;
#ifdef PERSON
in vec3 vObj;
flat in float vStuff;
#endif

uniform samplerCube uEnv, uEnvWas;
uniform float uEnvMix;
// The new reflection fades in over the old one, so glass never snaps.
vec3 mirror(vec3 r, float lod) {
  vec3 c = textureLod(uEnv, r, lod).rgb;
  return uEnvMix < 1. ? mix(textureLod(uEnvWas, r, lod).rgb, c, uEnvMix) : c;
}
uniform float uProbe;
uniform sampler2DShadow uShadow0, uShadow1, uShadow2;
uniform mat4 uShadowMat[3];
uniform vec3 uSplits;
uniform vec4 uTexel;
uniform vec3 uCamDir;
uniform float uLights, uHome, uAlarm, uFixed, uGaze;
uniform vec3 uHomeAt;
uniform float uSlot, uFloor;
uniform vec3 uOwl;
uniform vec3 uPhoneAt, uPhoneN;

float tap(int c, vec3 q) {
  if (c == 0) return texture(uShadow0, q);
  if (c == 1) return texture(uShadow1, q);
  return texture(uShadow2, q);
}
float shadow(vec3 p, vec3 n, float depth) {
  if (uProbe > .5) return 1.;
  int c = depth < uSplits.x ? 0 : depth < uSplits.y ? 1 : 2;
  if (depth > uSplits.z) return 1.;
  float t = c == 0 ? uTexel.x : c == 1 ? uTexel.y : uTexel.z;
  vec3 q = (uShadowMat[c] * vec4(p + n * t * 1.6, 1.)).xyz;
  if (any(lessThan(q, vec3(0.))) || any(greaterThan(q, vec3(1.)))) return 1.;
  float a = 6.283 * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(.06711056, .00583715))));
  mat2 r = mat2(cos(a), sin(a), -sin(a), cos(a));
  float s = 0.;
  const vec2 P[6] = vec2[6](vec2(-.33, .77), vec2(.86, .3), vec2(-.79, -.33), vec2(.23, -.86), vec2(.2, .16), vec2(-.1, -.2));
  for (int i = 0; i < 6; i++) s += tap(c, vec3(q.xy + r * P[i] * uTexel.w * 1.7, q.z - .0004));
  s /= 6.;
  return mix(s, 1., smoothstep(uSplits.z * .8, uSplits.z, depth));
}
vec3 env(vec3 r, float lod) {
  if (uProbe > .5) return sky(normalize(vec3(r.x, abs(r.y) + .02, r.z)));
  return mirror(r, lod);
}
float fres(float c, float f0) { return f0 + (1. - f0) * pow(1. - clamp(c, 0., 1.), 5.); }

/** Lamplight. Most rooms are warm, a few are not. */
vec3 lampOf(vec2 cell, float seed) {
  float q = hash3(vec3(cell, seed * 7.7));
  return q < .6 ? vec3(1., .62, .29) : q < .92 ? vec3(1., .82, .6) : vec3(.6, .85, .84);
}
float litOf(vec2 cell, float seed, float lit) {
  // Neighbours share offices, and whole floors go dark together.
  float unit = hash3(vec3(floor(cell.x * .5 + .5 * mod(cell.y, 2.)), cell.y, seed * 91.7));
  float fl = hash(vec2(cell.y, seed * 311.));
  return step(unit, lit * uLights * (.25 + 1.4 * fl)) * mix(.22, 1.25, hash(cell + seed * 50.));
}
float rbox(vec2 p, vec2 b, float r) { vec2 q = abs(p) - b + r; return length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r; }
float cut(float d, float a) { return clamp(.5 - d / a, 0., 1.); }

/** What a room looks like from the street: a real box, cast behind the glass. */
vec3 room(vec2 cell, vec2 f, float w, vec3 dir, float seed, float on, float aa) {
  float id = hash3(vec3(cell, seed * 53.7));
  float id2 = hash3(vec3(cell.yx + 7., seed * 37.1));
  float deep = 1.7 + 1.6 * id2;
  const float LO = .1, HI = .96;
  vec3 p = vec3(f.x * w, clamp(f.y, LO + .004, HI - .004), 0.);
  vec3 inv = 1. / (dir + sign(dir) * 1e-4);
  float tx = ((dir.x > 0. ? w : 0.) - p.x) * inv.x;
  float ty = ((dir.y > 0. ? HI : LO) - p.y) * inv.y;
  float tz = deep * inv.z;
  float t = min(tx, min(ty, tz));
  vec3 h = p + dir * t;
  vec3 lamp = lampOf(cell, seed);
  vec3 paint = mix(vec3(.74, .69, .6), mix(vec3(.42, .5, .5), vec3(.62, .5, .42), step(.5, id)), step(.45, id2));
  // Corners hold a little shade.
  float ex = min(h.x, w - h.x), ey = min(h.y - LO, HI - h.y), ez = min(h.z + .4, deep - h.z);
  float occ = t == tx ? min(ey, ez) : t == ty ? min(ex, ez) : min(ex, ey);
  occ = .5 + .5 * smoothstep(0., .34, occ);
  float a = aa * (1. + t * .5) + .004;
  vec3 col = paint;
  float glow = 0.;
  // Pendants, hung in a row.
  float bulbs = 0.;
  if (t == ty && dir.y > 0.) {
    col = vec3(.72);
    vec2 q = vec2(mod(h.x, w * .5) - w * .25, mod(h.z, .9) - .45);
    glow = cut(rbox(q, vec2(w * .15, .035), .03), a) * 7.;
    bulbs = exp(-dot(q, q) * 9.) * .8;
  } else if (t == ty) {
    float board = .82 + .18 * hash(vec2(floor(h.x * 5.), 3.));
    col = mix(vec3(.27, .17, .1), vec3(.2, .21, .22), step(.6, id)) * board;
    float rug = cut(rbox(vec2(h.x - w * .5, h.z - deep * .55), vec2(w * .3, deep * .24), .04), a);
    col = mix(col, mix(vec3(.3, .11, .08), vec3(.12, .2, .19), step(.5, id2)), rug * step(.4, id));
  } else if (t == tz) {
    vec2 q = vec2(h.x, h.y);
    // A doorway, pictures, or a wall of books.
    float door = cut(rbox(q - vec2(w * (.16 + .1 * id2), .42), vec2(.17, .33), .01), a);
    col = mix(col, vec3(.10, .075, .055), door);
    if (id > .55) {
      vec2 g = vec2(q.x - w * .66, q.y - .55);
      float shelf = cut(rbox(g, vec2(w * .24, .27), .01), a);
      float row = floor(q.y * 9.);
      float bk = hash(vec2(floor(q.x * 26.), row + seed));
      vec3 books = mix(vec3(.32, .12, .08), mix(vec3(.1, .2, .19), vec3(.5, .42, .3), step(.6, bk)), step(.3, bk));
      books *= step(fract(q.y * 9.), .55 + .35 * bk);
      col = mix(col, books, shelf * .9);
    } else {
      vec2 g = q - vec2(w * .62, .6);
      float fr = cut(rbox(g, vec2(.26, .16), .005), a), art = cut(rbox(g, vec2(.23, .13), .003), a);
      col = mix(col, vec3(.05), fr);
      col = mix(col, mix(vec3(.62, .3, .16), vec3(.16, .34, .3), smoothstep(-.1, .1, g.x + g.y * 1.4 + .1 * sin(g.x * 20.))), art);
    }
  }
  // Things standing in the room, on two planes.
  float z = h.z;
  for (int i = 1; i >= 0; i--) {
    float dz = deep * (i == 0 ? .34 : .68);
    vec3 k = p + dir * dz * inv.z;
    if (dz > h.z + .001 && t != tz) continue;
    float hh = hash3(vec3(cell, float(i) * 5. + seed * 13.));
    vec2 q = vec2(k.x - w * (.24 + .52 * hash(cell + float(i) * 3.)), k.y - LO);
    float d = 9.;
    vec3 m = vec3(.07, .06, .055);
    if (hh < .3) { d = min(rbox(q - vec2(0., .1), vec2(.38, .08), .04), rbox(q - vec2(0., .19), vec2(.34, .1), .05)); m = mix(vec3(.14, .17, .16), vec3(.3, .16, .09), id); }
    else if (hh < .55) { d = min(rbox(q - vec2(0., .235), vec2(.42, .014), .005), rbox(vec2(abs(q.x) - .37, q.y - .11), vec2(.012, .11), .004)); d = min(d, rbox(q - vec2(.08, .37), vec2(.16, .09), .01)); }
    else if (hh < .7) {
      // Somebody up late.
      d = min(length(q - vec2(0., .5)) - .038, rbox(q - vec2(0., .345), vec2(.068, .115), .055));
      d = min(d, rbox(vec2(abs(q.x) - .03, q.y - .13), vec2(.026, .14), .02)); m = mix(vec3(.05, .055, .06), vec3(.2, .08, .05), id2);
    } else if (hh < .84) {
      float an = atan(q.x, q.y - .2);
      d = min(length(q - vec2(0., .33)) - .13 - .05 * sin(an * 7. + id * 9.), rbox(q - vec2(0., .07), vec2(.06, .07), .01)); m = vec3(.035, .085, .045);
    }
    float c2 = cut(d, a);
    col = mix(col, m, c2); glow *= 1. - c2; z = mix(z, k.z, c2); occ = mix(occ, 1., c2);
  }
  float fall = (.35 + .75 * smoothstep(LO, HI, h.y)) * exp(-z * .16) + bulbs;
  vec3 c = col * lamp * fall * occ * on * 1.15 + glow * lamp * on * .55;
  // Daylight reaches a little way in.
  c += col * occ * (uHorizon * .24 + uKeyCol * .035) * exp(-z * .95);
  // Curtains, drawn back or nearly shut, hanging in folds.
  float shut = id2 > .62 ? .12 + .3 * fract(id * 17.) : 0.;
  float edge = min(p.x, w - p.x) / w;
  float cur = cut((edge - shut) * w, aa * 1.5) * step(.001, shut);
  float fold = .62 + .38 * sin(p.x * 46. + sin(p.y * 5.) * .6);
  vec3 cloth = mix(vec3(.8, .74, .62), vec3(.45, .52, .5), step(.5, id));
  c = mix(c, cloth * fold * (lamp * on * .34 + uHorizon * .12), cur);
  return c;
}

/** Shop windows spilling onto the pavement. */
vec3 shopGlow(vec3 p, vec3 n) {
  float z = p.z - 97.9;
  if (abs(z) > 14. || p.x < -172. || p.x > -28.) return vec3(0.);
  float u = abs(fract((p.x + 130.) / 13.5 + .5) - .5) * 13.5;
  vec3 L = vec3(max(u - 2.6, 0.), p.y - 1.5, z - .5);
  float d = 1. / (1. + dot(L, L) * .55);
  float under = p.y < 2.2 ? 1. : .35;
  return vec3(1., .62, .32) * uLights * d * under * (z > -.3 ? 1.5 : 0.) * (.35 + .65 * max(n.y, abs(n.z)));
}
vec3 streetGlow(vec3 p) { return vec3(1., .56, .24) * uLights * .20 * exp(-p.y * .34); }

/** The one room that is really built. */
vec3 roomLight(vec3 p, vec3 n, vec3 base) {
  vec3 q = p - uHomeAt;
  vec3 c = vec3(0.);
  vec3 L = vec3(2.12, .60, -.44) - q;
  float d2 = dot(L, L);
  float lamp = max(dot(n, normalize(L)), 0.) * .8 + .2;
  c += vec3(1., .62, .3) * uHome * lamp * .62 / (d2 + .10);
  vec3 C = vec3(1.4, 1.02, .1) - q;
  c += vec3(1., .78, .54) * uHome * (max(dot(n, normalize(C)), 0.) * .5 + .16) * .8;
  // The screen always has something to say.
  vec3 M = vec3(2.2, .62, .16) - q;
  float md = dot(M, M);
  float toward = smoothstep(-.1, .5, dot(normalize(-M), vec3(-1., 0., 0.)));
  vec3 scr = mix(vec3(.35, .75, .6) * .3, vec3(3.4, .2, .1), uAlarm);
  c += scr * toward * (max(dot(n, normalize(M)), 0.) + .16) * .26 / (md + .12);
  c += (uHorizon * .5 + uKeyCol * .03) * exp(-q.x * .7);
  c += uGaze * vec3(.1, 1., .5) * .28 * exp(-q.x * .6) * (1. - uHome);
  return base * c;
}

vec3 code(vec2 uv) {
  float rows = 13.;
  vec2 g = vec2(uv.x, (1. - uv.y) * rows);
  float r = floor(g.y);
  float ln = hash(vec2(r, 4.));
  float ind = floor(hash(vec2(r, 8.)) * 3.) * .05 + .1;
  float on = step(.22, fract(g.y)) * step(fract(g.y), .68);
  float word = step(.24, noise(vec2(uv.x * 42., r * 9.1)));
  float len = ind + .18 + ln * .5;
  float txt = on * word * step(ind, uv.x) * step(uv.x, len) * step(.12, ln);
  vec3 c = vec3(.012, .017, .018);
  vec3 ink = ln < .35 ? vec3(.25, .9, .55) : ln < .7 ? vec3(.75, .78, .76) : vec3(.95, .7, .36);
  c += ink * txt * .85;
  c += .22 * on * step(.03, uv.x) * step(uv.x, .055);
  float bad = step(abs(r - 6.), .1);
  vec3 mark = mix(vec3(.1, .9, .45), vec3(1.7, .12, .07), uAlarm);
  float flash = max(uAlarm * (.6 + .4 * sin(uTime * 5.)), uFixed);
  c = mix(c, c * .6 + mark * .42 + txt * mark, bad * flash);
  c += mark * step(uv.x, .012) * bad * flash;
  float cur = step(abs(uv.x - .44), .006) * step(abs(r - 6.), .1) * step(.5, fract(uTime * 1.1));
  return (c + cur) * 1.5;
}

void main() {
  int kind = int(vInfo.x + .5);
  vec3 N = normalize(vNor);
  vec3 E = vPos - cameraPosition;
  float dist = length(E);
  vec3 V = E / dist;
  float vz = dot(E, uCamDir);
  float NV = max(dot(N, -V), 0.);
  vec3 c;

  if (kind == 4) {
    // Lights. info.w: 0 always on, 1 aviation light, 2 street lamp.
    float k = vInfo.w > 1.5 ? uLights : vInfo.w > .5 ? (.12 + smoothstep(.6, 1., sin(uTime * 1.7 + vInfo.y * 3.))) * max(uNight, .15) : mix(.35, 1., uNight);
    c = vTint * k;
  } else if (kind == 5) {
    c = vInfo.y > .5 ? mix(vec3(.02), vec3(4.2, 2.5, 1.1), uHome) : roomLight(vPos, N, vTint);
  } else if (kind == 6) {
    c = code(vUv);
  } else {
    float key = max(dot(N, uKeyDir), 0.);
    float sh = key > 0. ? shadow(vPos, N, vz) : 0.;
    float ao = mix(.34, 1., smoothstep(0., 16., vPos.y));
    vec3 amb = mix(uHorizon, uZenith, N.y * .5 + .5) * ao * .75 + vec3(.0025, .0035, .0035);
    vec3 light = uKeyCol * key * sh + amb + streetGlow(vPos) * (1. - max(N.y, 0.) * .5) + shopGlow(vPos, N);

    if (kind <= 1) {
      bool glass = kind == 0;
      vec2 cell = floor(vUv), f = fract(vUv);
      vec2 px = fwidth(vUv);
      float w = vInfo.z;
      float seed = vInfo.y;
      float lit = vInfo.w;
      bool mine = abs(seed - .777) < .0005 && abs(cell.x - uSlot) < .5 && abs(cell.y - uFloor) < .5;
      vec3 T = normalize(cross(vec3(0., 1., 0.), N));
      vec3 dir = vec3(dot(V, T), V.y, max(dot(V, -N), .02));

      // The opening: how much of this pixel is glass rather than frame.
      vec2 lo = glass ? vec2(.035 / w, .11) : vec2(.27, .24);
      vec2 hi = glass ? vec2(1. - .035 / w, .985) : vec2(.73, .84);
      vec2 a0 = clamp((f - lo) / px + .5, 0., 1.), a1 = clamp((hi - f) / px + .5, 0., 1.);
      float open = a0.x * a0.y * a1.x * a1.y;
      float far = smoothstep(.35, .95, max(px.x, px.y));
      float share = (hi.x - lo.x) * (hi.y - lo.y);
      if (glass && !mine) {
        vec2 th = vec2(.011 / w, .009);
        vec2 mid = abs(vec2(f.x - .5, f.y - .80)) - th;
        vec2 bar2 = clamp(mid / px + .5, 0., 1.);
        open *= mix(bar2.x * bar2.y, 1., smoothstep(.05, .22, max(px.x, px.y)));
      }
      open = mix(open, share, far);
      if (mine && open > .5 && uProbe < .5) discard;

      vec3 frame = glass ? vec3(.075, .082, .085) : vTint * (.72 + .4 * noise(vec2(vUv.x * 3., vPos.y * 2.)));
      // The slab behind a curtain wall reads as darker glass.
      if (!glass && vPos.y < 1.) frame *= .6;
      c = frame * light;

      float on = litOf(cell, seed, lit);
      vec3 inside;
      if (uProbe > .5) inside = lampOf(cell, seed) * on * .42 + uHorizon * .03;
      else inside = far < .99 ? room(cell, f, w, dir, seed, on, max(px.x * w, px.y)) : vec3(0.);
      if (glass) inside *= mix(vec3(1.), vTint, .35);
      if (far > .01) inside = mix(inside, vec3(1., .66, .35) * lit * uLights * .30 * (.6 + .8 * hash(vec2(floor(vUv.y * .5), seed * 90.))) + uHorizon * .03, far);
      if (mine) inside = vec3(1., .6, .28) * uHome * .6 + vec3(6., .3, .15) * uAlarm * (uProbe > .5 ? .15 : 1.);

      // Each pane is hung by hand, so no two reflect quite the same way.
      vec2 j = (vec2(hash(cell + seed * 70.), hash(cell.yx + seed * 40.)) - .5) * (glass ? .034 : .02);
      vec2 bow = (f - .5) * (glass ? .02 : .0);
      vec3 M = normalize(N + T * (j.x + bow.x) * (1. - far) + vec3(0., (j.y + bow.y) * (1. - far), 0.));
      float F = fres(max(dot(M, -V), 0.), glass ? .17 : .06);
      vec3 R = reflect(V, M);
      vec3 mir = env(R, glass ? 0. : 1.) * (glass ? mix(vec3(1.), vTint, .45) : vec3(1.));
      vec3 hv = normalize(uKeyDir - V);
      float spec = pow(max(dot(M, hv), 0.), 900.) * 26. * sh;
      vec3 pane = inside * (1. - F) + mir * F + uKeyCol * spec * F * 3.;
      c = mix(c, pane, open);
    } else if (kind == 2) {
      // Streets run down the middle of each gap; lots sit on the multiples.
      vec2 g = abs(mod(vPos.xz, 24.) - 12.);
      float road = 1. - smoothstep(3.5, 3.56, min(g.x, g.y));
      float cross2 = step(max(g.x, g.y), 3.5);
      float along = g.x < g.y ? vPos.z : vPos.x;
      float side = min(g.x, g.y);
      float dash = step(side, .07) * step(.5, fract(along * .33)) * (1. - cross2);
      float zebra = step(abs(max(g.x, g.y) - 4.6), .8) * step(side, 3.3) * step(.5, fract((g.x < g.y ? vPos.x : vPos.z) * 2.6));
      float grain = fbm(vPos.xz * 1.7);
      vec3 b = mix(vec3(.15, .145, .135) * (.8 + .4 * grain), vec3(.032, .034, .036) * (.7 + .6 * grain), road);
      float slab = (1. - road) * smoothstep(.04, .015, min(fract(vPos.x * 2.), fract(vPos.z * 2.)));
      b *= 1. - .3 * slab * smoothstep(40., 8., dist);
      float paint = max(dash, zebra) * smoothstep(170., 60., dist) * road;
      b = mix(b, vec3(.5), paint * .75);
      // Light pooling under each lamp.
      vec2 l = vec2(abs(abs(mod(vPos.x, 24.) - 12.) - 4.1), mod(vPos.z, 12.) - 6.);
      float inLamps = step(abs(vPos.x), 156.) * step(-190., vPos.z) * step(vPos.z, 132.);
      float pool = 1. / (1. + dot(l, l) * .42);
      vec3 lp = vec3(1., .58, .26) * uLights * pool * pool * 1.7 * inLamps;
      c = b * (uKeyCol * key * sh + amb * .8 + lp + vec3(1., .6, .3) * .045 * uLights + shopGlow(vPos, N));
      // It rained earlier.
      float wet = smoothstep(.42, .62, fbm(vPos.xz * .16 + 4.)) * mix(.45, 1., road) * mix(.35, 1., uNight);
      vec3 M = normalize(N + vec3(noise(vPos.xz * 3.) - .5, 0., noise(vPos.zx * 3.) - .5) * .05);
      float F = fres(dot(M, -V), .03);
      c += env(reflect(V, M), 2.2) * F * (.12 + .88 * wet);
    } else if (kind == 7) {
      vec3 leaf = vTint * (.7 + .7 * hash3(floor(vPos * 7.)));
      float thru = pow(max(dot(V, uKeyDir), 0.), 3.) * .7;
      c = leaf * (light + uKeyCol * sh * thru + streetGlow(vPos) * 1.4);
    } else if (kind == 8) {
#ifdef PERSON
      // 0 skin, 1 cloth, 2 denim, 3 hair, 4 shoe or hard, 5 eye, 6 knit
      int st = int(vStuff + .5);
      // Fine detail fades out before it is smaller than a pixel, or it would crawl.
      float near = smoothstep(1.3, .35, dist), fine = smoothstep(.55, .18, dist);
      float ao2 = vUv.x;
      vec3 base = vTint;
      float gloss = .0, pw = 20.;
      vec3 q = vObj;
      if (st == 0) {
        float mot = noise(q.xy * 90.) * .5 + noise(q.zy * 210.) * .5;
        base *= .9 + .2 * mot;
        N = normalize(N + (vec3(noise(q.xy * 900.), noise(q.yz * 900.), noise(q.zx * 900.)) - .5) * .10 * fine);
        gloss = .055; pw = 22.;
      } else if (st == 1 || st == 6) {
        float cre = noise(vec2(q.x * 9. + q.z * 6., q.y * 26.)) - noise(vec2(q.x * 9. + q.z * 6. + .12, q.y * 26. + .35));
        N = normalize(N + vec3(cre * .5, cre, cre * .4) * .55);
        float a = atan(q.x, q.z);
        if (st == 6) { float rib = sin(a * 130.) * .5 + .5; base *= mix(1., .72 + .4 * rib, near); }
        else base *= 1. + (.16 * (sin(q.x * 2400.) * sin(q.y * 2400.) + noise(q.xy * 700.) - .5)) * fine;
        base *= .88 + .24 * noise(q.xy * 14. + q.z * 9.);
        gloss = .008; pw = 6.;
      } else if (st == 2) {
        float cre = noise(vec2(q.x * 12., q.y * 30.)) - noise(vec2(q.x * 12. + .15, q.y * 30. + .4));
        N = normalize(N + vec3(cre * .4, cre, cre * .3) * .6);
        base *= .85 + .3 * noise(q.xy * vec2(60., 300.)) + .35 * smoothstep(.16, .0, abs(q.y - .56)) * smoothstep(.0, -.09, q.z);
      } else if (st == 3) {
        N = normalize(N + (vec3(noise(q.xy * 420.), noise(q.yz * 420.), noise(q.zx * 420.)) - .5) * .9 * (.15 + .85 * near));
        gloss = .03; pw = 12.;
      } else if (st == 4) { gloss = .05; pw = 30.; }
      else { gloss = .45; pw = 160.; }
      float wrap = st == 0 ? .4 : .2;
      vec3 L = uPhoneAt - vPos;
      float d2 = dot(L, L) / .0918;
      vec3 l = normalize(L);
      float cone = smoothstep(.1, .9, dot(-l, uPhoneN));
      float ph = clamp((dot(N, l) + wrap) / (1. + wrap), 0., 1.) * cone / (d2 + .06);
      vec3 l1 = normalize(vec3(-.7, .62, .3)), l2 = normalize(vec3(.75, .55, -.42));
      vec3 warm = vec3(1., .74, .5) * uLights;
      vec3 k1 = clamp((vec3(dot(N, l1)) + wrap * vec3(1., .6, .45)) / (1. + wrap), 0., 1.);
      vec3 k2 = clamp((vec3(dot(N, l2)) + wrap * vec3(1., .6, .45)) / (1. + wrap), 0., 1.);
      float kk = clamp((dot(N, uKeyDir) + wrap) / (1. + wrap), 0., 1.);
      vec3 li = uKeyCol * kk * mix(.25, 1., sh) + amb * 1.2 + warm * (k1 * 1.2 + k2 * .8 + .1) + vec3(.6, .84, .95) * ph * .11;
      c = base * li * ao2;
      vec3 sp = warm * pow(max(dot(N, normalize(l1 - V)), 0.), pw) + warm * .7 * pow(max(dot(N, normalize(l2 - V)), 0.), pw) + vec3(.6, .84, .95) * ph * .25 * pow(max(dot(N, normalize(l - V)), 0.), pw);
      c += sp * gloss * ao2;
      // Light catching the edge of cloth and hair.
      c += pow(1. - NV, 4.) * ao2 * (warm * .05 + uHorizon * .35) * (base * 6. + .1);
#endif
    } else {
      c = vTint * light;
    }
    // The owl's stare, falling across the city.
    if (uGaze > .001) {
      vec3 a = uHomeAt + vec3(0., .5, 0.) - uOwl;
      vec3 q = vPos - uOwl;
      float al = dot(q, normalize(a));
      float rad = length(q - normalize(a) * al);
      float cone = smoothstep(1., .35, rad / (1. + al * .055)) * step(0., al);
      c += cone * uGaze * vec3(.07, .8, .42) * mix(.07, .22, smoothstep(6., 40., dist)) * max(dot(N, -normalize(a)), 0.);
    }
  }

  // Haze, thicker near the ground and warm where the streets are.
  float fd = dist * .0036 * mix(.62, 1., uNight);
  float fh = exp(-max(vPos.y, 0.) * .016);
  float fog = 1. - exp(-fd * fd * (.35 + 1.1 * fh));
  float s = pow(max(dot(V, uKeyDir), 0.), 5.);
  vec3 fc = uFog + vec3(.9, .5, .22) * .035 * uLights * fh + uKeyCol * s * .06;
  // Far enough away, the haze is the sky.
  fc = mix(fc, mix(uHorizon, uZenith, 1. - exp(-max(V.y, 0.) * mix(6.5, 4.2, uNight))), smoothstep(.55, .98, fog));
  c = mix(c, fc, fog);
  o = vec4(min(c, vec3(40.)), 1.);
}`;

/** Screens and signs. */
export const screenVert = /* glsl */ `
out vec2 vUv; out vec3 vPos, vNor;
void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.); vPos = w.xyz; vNor = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`;
export const screenFrag = /* glsl */ `${COMMON}
in vec2 vUv; in vec3 vPos, vNor;
out vec4 o;
uniform sampler2D uMap;
uniform vec2 uCrop;
uniform float uGain, uAlpha, uOn;
uniform samplerCube uEnv, uEnvWas;
uniform float uEnvMix;
// The new reflection fades in over the old one, so glass never snaps.
vec3 mirror(vec3 r, float lod) {
  vec3 c = textureLod(uEnv, r, lod).rgb;
  return uEnvMix < 1. ? mix(textureLod(uEnvWas, r, lod).rgb, c, uEnvMix) : c;
}
uniform float uProbe;
void main() {
  vec2 uv = vec2(vUv.x, 1. - (1. - vUv.y) * uCrop.y);
  vec4 t = texture(uMap, uv);
  vec3 V = normalize(vPos - cameraPosition);
  float F = .04 + .5 * pow(1. - max(dot(normalize(vNor), -V), 0.), 5.);
  vec3 c = t.rgb * uGain * uOn;
  if (uAlpha > .5) { if (t.a < .4) discard; }
  else if (uProbe < .5) { vec3 r = reflect(V, normalize(vNor)); c += mirror(r, 0.) * F; }
  float d = distance(vPos, cameraPosition) * .0036;
  c = mix(c, uFog, 1. - exp(-d * d));
  o = vec4(c, 1.);
}`;

/** The owl: dark metal, a lit face, and eyes. */
export const owlFrag = /* glsl */ `${COMMON}
in vec2 vUv; in vec3 vPos, vNor;
out vec4 o;
uniform vec3 uColor;
uniform float uGlow;
uniform samplerCube uEnv, uEnvWas;
uniform float uEnvMix;
// The new reflection fades in over the old one, so glass never snaps.
vec3 mirror(vec3 r, float lod) {
  vec3 c = textureLod(uEnv, r, lod).rgb;
  return uEnvMix < 1. ? mix(textureLod(uEnvWas, r, lod).rgb, c, uEnvMix) : c;
}
uniform float uProbe;
void main() {
  vec3 N = normalize(vNor), V = normalize(vPos - cameraPosition);
  float face = smoothstep(.6, .95, N.z);
  vec3 m = vec3(.03) * (max(dot(N, uKeyDir), 0.) * uKeyCol + uHorizon + .02);
  if (uProbe < .5) { vec3 r = reflect(V, N); m += mirror(r, 1.) * (.1 + .6 * pow(1. - max(dot(N, -V), 0.), 5.)); }
  vec3 c = m + uColor * uGlow * mix(.10, 1., face);
  float d = distance(vPos, cameraPosition) * .0036;
  c = mix(c, uFog, 1. - exp(-d * d * .7));
  o = vec4(c, 1.);
}`;

/** Light you can see in the air. */
export const beamVert = /* glsl */ `
out vec3 vPos, vNor; out float vAlong;
void main() { vAlong = uv.y; vec4 w = modelMatrix * vec4(position, 1.); vPos = w.xyz; vNor = mat3(modelMatrix) * normal; gl_Position = projectionMatrix * viewMatrix * w; }`;
export const beamFrag = /* glsl */ `${COMMON}
in vec3 vPos, vNor; in float vAlong;
out vec4 o;
uniform float uGaze;
void main() {
  vec3 V = normalize(vPos - cameraPosition);
  float e = pow(abs(dot(normalize(vNor), V)), 2.2);
  float dust = .55 + .9 * noise(vPos.xy * .35 + uTime * .25) * noise(vPos.zy * .22 - uTime * .12);
  float a = e * dust * uGaze * mix(.10, .5, pow(1. - vAlong, 2.)) * smoothstep(0., 3., distance(vPos, cameraPosition) - 2.);
  o = vec4(vec3(.06, 1., .46) * a, 1.);
}`;

/* ── The lens ─────────────────────────────────────────── */
export const quadVert = /* glsl */ `out vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }`;

const COC = /* glsl */ `
uniform sampler2D uDepth;
uniform vec4 uLens; // near, far, focus, strength
float depthAt(vec2 uv) { float z = texture(uDepth, uv).r; return uLens.x * uLens.y / (uLens.y - z * (uLens.y - uLens.x)); }
float cocOf(float d) { return clamp(uLens.w * abs(1. / uLens.z - 1. / d) * uLens.z, 0., 1.); }
`;
export const prefilterFrag = /* glsl */ `precision highp float;
in vec2 vUv; out vec4 o; uniform sampler2D uMap; uniform vec2 uPx;
${COC}
void main() {
  vec3 c = vec3(0.); float w = 0.;
  for (int i = 0; i < 4; i++) {
    vec2 q = vUv + (vec2(i & 1, i >> 1) - .5) * uPx;
    vec3 s = texture(uMap, q).rgb;
    float k = 1. / (1. + max(s.r, max(s.g, s.b)) * .25);
    c += s * k; w += k;
  }
  float d = depthAt(vUv);
  o = vec4(c / w, sign(d - uLens.z) * cocOf(d));
}`;
export const bokehFrag = /* glsl */ `precision highp float;
in vec2 vUv; out vec4 o; uniform sampler2D uMap; uniform vec2 uPx; uniform float uRad;
void main() {
  vec4 m = texture(uMap, vUv);
  float me = abs(m.a) * uRad;
  vec3 c = m.rgb; float tot = 1., r = STEP, ang = 0., spread = me;
  for (int i = 0; i < TAPS; i++) {
    if (r > uRad) break;
    vec4 s = texture(uMap, vUv + vec2(cos(ang), sin(ang)) * uPx * r);
    float k = abs(s.a) * uRad;
    if (s.a > m.a) k = clamp(k, 0., me * 2.);
    float on = smoothstep(r - .7, r + .7, k);
    c += mix(c / tot, s.rgb, on);
    spread = max(spread, on * k * step(s.a, 0.));
    tot += 1.; ang += 2.39996323; r += STEP / r;
  }
  o = vec4(c / tot, spread / uRad);
}`;
export const downFrag = /* glsl */ `precision highp float;
in vec2 vUv; out vec4 o; uniform sampler2D uMap; uniform vec2 uPx; uniform float uFirst;
vec3 t(vec2 d) { return min(texture(uMap, vUv + d * uPx).rgb, vec3(24.)); }
void main() {
  vec3 c = t(vec2(0.)) * .25 + (t(vec2(-1., -1.)) + t(vec2(1., -1.)) + t(vec2(-1., 1.)) + t(vec2(1., 1.))) * .1875;
  if (uFirst > .5) { float l = max(c.r, max(c.g, c.b)); c *= smoothstep(.25, 1.6, l); }
  o = vec4(c, 1.);
}`;
export const upFrag = /* glsl */ `precision highp float;
in vec2 vUv; out vec4 o; uniform sampler2D uMap; uniform vec2 uPx;
vec3 t(float x, float y) { return texture(uMap, vUv + vec2(x, y) * uPx).rgb; }
void main() {
  o = vec4((t(-1., -1.) + t(1., -1.) + t(-1., 1.) + t(1., 1.) + 2. * (t(0., -1.) + t(0., 1.) + t(-1., 0.) + t(1., 0.)) + 4. * t(0., 0.)) / 16., 1.);
}`;
export const finalFrag = /* glsl */ `precision highp float;
in vec2 vUv; out vec4 o;
uniform sampler2D uMap, uBlur, uBloom;
uniform float uExposure, uBloomAmt, uTime, uVig, uFade;
uniform vec2 uRes;
${COC}
vec3 aces(vec3 x) {
  const mat3 A = mat3(.59719, .076, .0284, .35458, .90834, .13383, .04823, .01566, .83777);
  const mat3 B = mat3(1.60475, -.10208, -.00327, -.53108, 1.10813, -.07276, -.07367, -.00605, 1.07602);
  x = A * x; x = (x * (x + .0245786) - .000090537) / (x * (.983729 * x + .432951) + .238081);
  return clamp(B * x, 0., 1.);
}
void main() {
  vec4 b = texture(uBlur, vUv);
  float k = max(cocOf(depthAt(vUv)), b.a);
  vec3 c = mix(texture(uMap, vUv).rgb, b.rgb, smoothstep(.02, .14, k));
  c += texture(uBloom, vUv).rgb * uBloomAmt;
  vec2 q = vUv - .5;
  c *= 1. - uVig * dot(q, q) * 1.5;
  c = aces(c * uExposure);
  c = pow(c, vec3(1. / 2.2));
  float g = fract(sin(dot(gl_FragCoord.xy + fract(uTime) * 61., vec2(12.9898, 78.233))) * 43758.5453) - .5;
  c += g * .022 * (1. - c * .6);
  o = vec4(mix(vec3(.031, .039, .039), c, uFade), 1.);
}`;
