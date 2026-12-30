import { caret, candles, chain, coins, GREEN, letters, naira, owl, type Box, type Now, type Part, type Pose } from "./scenes";
import { LINES } from "./glyphs";
import type { Solid } from "./solids";
import { VIEW } from "./view";

const vert = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in float aE;
uniform mat3 uR; uniform vec3 uT; uniform vec2 uSy; uniform vec2 uSize; uniform float uFlat;
out vec3 vN, vP; out float vE;
const float D = 1500.;
void main() {
  vec3 p = uR * (aP * vec3(1., uSy.y, 1.) * uSy.x) + uT;
  vP = p; vN = uR * aN; vE = aE;
  // The shadow: everything pressed on to the page behind, pushed away from the light.
  if (uFlat > .5) p = vec3(p.x + p.z * .3 + 3., p.y + p.z * .62 + 7., 0.);
  float w = max(.08, (D - p.z) / D);
  gl_Position = vec4((p.x - uSize.x * .5) / (uSize.x * .5), -(p.y - uSize.y * .5) / (uSize.y * .5), -p.z / 3000. * w, w);
}`;
const frag = `#version 300 es
precision highp float;
in vec3 vN, vP; in float vE; out vec4 o;
uniform float uFlat, uTime; uniform vec2 uSize, uLook; uniform vec3 uFace, uSide; uniform float uMetal;
float box(vec2 p, vec2 c, vec2 h, float s) { vec2 d = abs(p - c) - h; return smoothstep(s, -s, max(d.x, d.y)); }
// A white photo studio: one big light above, a strip on the right, dark in front.
vec3 studio(vec3 r) {
  vec2 p = r.xy / (abs(r.z) + .3);
  vec3 c = mix(vec3(.02, .021, .025), vec3(.30, .31, .34), smoothstep(.1, -1., r.y));
  c += 2.2 * box(p, vec2(-.5, 1.7), vec2(1.3, .6), .3);
  c += .9 * box(p, vec2(2., .2), vec2(.3, 1.3), .25);
  c += .35 * box(p, vec2(-2.3, -.1), vec2(.35, 1.2), .3);
  return c;
}
void main() {
  if (uFlat > .5) { o = vec4(1.); return; }
  vec3 n = normalize(vN * vec3(1., -1., 1.));
  vec3 v = normalize(vec3((uSize * .5 - vP.xy) * vec2(1., -1.), 1500. - vP.z));
  vec3 r = reflect(-v, n);
  float nv = clamp(dot(n, v), 0., 1.);
  float f = .04 + .3 * pow(1. - nv, 5.);
  // The edges are bright polished metal, the faces deep and glossy.
  vec3 base = mix(uFace, uSide, vE);
  float key = clamp(dot(n, normalize(vec3(-.45, .75, .55))) * .5 + .5, 0., 1.);
  vec3 env = studio(r);
  vec3 c = base * mix(mix(.35 + .95 * key, .5 + .72 * smoothstep(.15, .95, key), vE), .28 + .62 * key, uMetal);
  c += env * mix(mix(vec3(f), base * .3, vE), base * 1.1 + f * .4, uMetal);
  // The cut edge catches a little of the light above; more would sparkle, being thinner than a pixel.
  c += (1. - vE) * (1. - uMetal) * smoothstep(.02, .5, 1. - n.z) * min(env, vec3(.7)) * .05;
  // Two soft bands of light that slide over the flat faces as you move.
  float d = dot(vP.xy / uSize.x, normalize(vec2(1., -.38)));
  float at = uTime * .035 + uLook.x * .16;
  float q1 = fract(d * .9 - at + .1) - .5, q2 = fract(d * .9 - at + .42) - .5;
  float band = exp(-q1 * q1 / .006) + .5 * exp(-q2 * q2 / .0012);
  c += band * pow(max(n.z, 0.), 10.) * (1. - vE) * (vec3(.03, .031, .034) + uFace * mix(.35, 1.1, uMetal));
  c = mix(12.92 * c, 1.055 * pow(max(c, 0.), vec3(1. / 2.4)) - .055, step(.0031308, c));
  o = vec4(min(c, 1.), 1.);
}`;
const quadVert = `#version 300 es
layout(location=0) in vec3 aP; out vec2 vUv; void main() { vUv = aP.xy; gl_Position = vec4(aP.xy * 2. - 1., 0., 1.); }`;
const blurFrag = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uMap; uniform vec2 uStep;
void main() { float s = 0., w = 0.; for (int i = -7; i <= 7; i++) { float g = exp(-float(i * i) / 22.); s += texture(uMap, vUv + uStep * float(i)).r * g; w += g; } o = vec4(s / w); }`;
const shadeFrag = `#version 300 es
precision highp float; in vec2 vUv; out vec4 o; uniform sampler2D uMap, uWide;
float h(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
void main() { float a = texture(uMap, vUv).r * .2 + texture(uWide, vUv).r * .17; a += (h(gl_FragCoord.xy) - .5) / 255.; o = vec4(vec3(.02, .025, .04) * a, a); }`;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** Fast in, then a long soft landing with the smallest overshoot. */
const land = (v: number) => 1 - (1 - v) ** 4 * (1 + 1.2 * v) + Math.sin(v * Math.PI) ** 2 * v * 0.02;

type Buf = { fb: WebGLFramebuffer; tex: WebGLTexture };
type Mesh = { vao: WebGLVertexArrayObject; n: number };
type Live = Part & { v: number; wait: number; from: number };
type Names = Record<string, WebGLUniformLocation | null>;

export class Engine {
  private gl: WebGL2RenderingContext;
  private main: WebGLProgram;
  private blur: WebGLProgram;
  private shade: WebGLProgram;
  private at = new Map<WebGLProgram, Names>();
  private meshes = new Map<Solid, Mesh>();
  private quad: WebGLVertexArrayObject;
  private bufs: Buf[] = [];
  private scenes: Live[][] = [];
  private scene = -1;
  private raf = 0;
  private t = 0;
  private last = 0;
  private w = 1;
  private h = 1;
  private small = false;
  private slow = 0;
  private s = 0.5;
  private sWant = 0.5;
  private look = { x: 0, y: 0 };
  private want = { x: 0, y: 0 };
  private typed = false;
  /** Skip all movement: show each scene finished. */
  still = false;

  constructor(private canvas: HTMLCanvasElement, private stage: HTMLElement) {
    const gl = canvas.getContext("webgl2", { antialias: true, alpha: true, premultipliedAlpha: true, powerPreference: "high-performance" });
    if (!gl) throw new Error("No WebGL2");
    this.gl = gl;
    this.main = this.program(vert, frag);
    this.blur = this.program(quadVert, blurFrag);
    this.shade = this.program(quadVert, shadeFrag);
    this.quad = this.upload({ v: new Float32Array([0, 1, 0, 1].flatMap((x, i) => [x, i >> 1, 0, 0, 0, 1, 0])), i: new Uint32Array([0, 1, 2, 2, 1, 3]) }).vao;
    this.measure();
  }

  private program(v: string, f: string) {
    const { gl } = this;
    const p = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]] as const) {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      gl.attachShader(p, s);
      if (process.env.NODE_ENV !== "production" && !gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("Shader failed");
    const names: Names = {};
    for (const n of ["uR", "uT", "uSy", "uSize", "uFlat", "uTime", "uLook", "uFace", "uSide", "uMetal", "uMap", "uWide", "uStep"]) names[n] = gl.getUniformLocation(p, n);
    this.at.set(p, names);
    return p;
  }
  private upload(s: Solid): Mesh {
    const known = this.meshes.get(s);
    if (known) return known;
    const { gl } = this;
    const vao = gl.createVertexArray()!;
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, s.v, gl.STATIC_DRAW);
    [[3, 0], [3, 12], [1, 24]].forEach(([size, off], i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, 28, off);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, s.i, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
    const m = { vao, n: s.i.length };
    this.meshes.set(s, m);
    return m;
  }

  /** Read where the page wants everything, and set out each scene. */
  measure() {
    const { gl, stage } = this;
    const o = stage.getBoundingClientRect();
    this.w = o.width;
    this.h = o.height;
    this.small = Math.min(o.width, o.height) < 600;
    this.size();
    this.bufs.forEach((b) => { gl.deleteFramebuffer(b.fb); gl.deleteTexture(b.tex); });
    this.bufs = [3, 3, 12, 12].map((k) => {
      const tex = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, Math.ceil(this.w / k), Math.ceil(this.h / k), 0, gl.RED, gl.UNSIGNED_BYTE, null);
      for (const [a, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, a, v);
      const fb = gl.createFramebuffer()!;
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      return { fb, tex };
    });
    const box = (e: Element): Box => {
      const r = e.getBoundingClientRect();
      return { x: r.left - o.left, y: r.top - o.top, w: r.width, h: r.height };
    };
    const old = this.scenes;
    this.scenes = [...stage.querySelectorAll<HTMLElement>("[data-panel]")].map((panel, si) => {
      const out: Part[] = [];
      let n = 0;
      panel.querySelectorAll<SVGElement>("[data-word]").forEach((e) => {
        const text = e.dataset.word!;
        out.push(...letters(text, box(e), VIEW(LINES[text].w), n, this.small));
        n += text.length;
      });
      const fig = panel.querySelector<HTMLElement>("[data-fig]");
      const make = { watchup: owl, intertrain: chain, kash: coins, worldstreet: candles, tsion: naira }[panel.dataset.panel!];
      if (fig && make) out.push(...make(box(fig)));
      return out.map((p, i) => ({ ...p, v: old[si]?.[i]?.v ?? 0, wait: old[si]?.[i]?.wait ?? 0, from: 0 }));
    });
    if (this.still) this.frame(0);
  }
  private size() {
    const dpr = Math.min(devicePixelRatio || 1, this.small ? 2.5 : 2) * (this.slow > 1 ? 0.6 : this.slow ? 0.78 : 1);
    this.canvas.width = Math.round(this.w * dpr);
    this.canvas.height = Math.round(this.h * dpr);
  }
  /** Send every shape to the graphics card and draw it once out of sight, so nothing stalls later. */
  *warm() {
    this.upload(caret());
    for (const s of this.scenes) for (const p of s) if (!this.meshes.has(p.solid)) { this.upload(p.solid); yield; }
  }

  point(x: number, y: number) {
    this.want = { x, y };
  }
  /** Where the page is: which scene, and how far through it (0 to 1). */
  scroll(scene: number, s: number) {
    this.sWant = s;
    if (scene !== this.scene) {
      const typing = this.scene < 0 && scene === 0;
      this.scene = scene;
      this.s = s < 0.5 ? 0 : 1;
      this.typed = typing;
      this.scenes.forEach((parts, i) => {
        const on = i === scene, last = parts.length;
        parts.forEach((p, j) => (p.wait = on ? (typing ? 0.15 + p.turn * 0.115 : 0.28 + p.turn * 0.055) : (last - j) * 0.012));
      });
    }
    if (this.still) this.frame(0);
  }

  private frame(dt: number) {
    if (this.scene < 0) return;
    this.t += dt;
    const k = 1 - Math.exp(-dt * 5);
    this.s = this.still ? 0.5 : this.s + (this.sWant - this.s) * k;
    this.look.x += (this.want.x - this.look.x) * k * 0.8;
    this.look.y += (this.want.y - this.look.y) * k * 0.8;
    const now: Now = { t: this.t, s: this.s, u: 0, look: this.look, W: this.w, H: this.h, still: this.still };
    const show: { solid: Solid; paint: Part["paint"]; pose: Pose }[] = [];
    this.scenes.forEach((parts, i) => parts.forEach((p) => {
      const on = i === this.scene;
      if (this.still) p.v = on ? 1 : 0;
      else if (p.wait > 0) p.wait -= dt;
      else p.v = clamp(p.v + (on ? dt / p.long : -dt / (p.long * 0.55)));
      if (p.v <= 0) return;
      // Leaving is quick and gathers speed; arriving lands softly.
      show.push({ solid: p.solid, paint: p.paint, pose: p.pose({ ...now, u: 1 - land(p.v) }) });
    }));
    this.mark(show);
    this.draw(show);
  }

  /** The green bar that runs ahead of the letters, then waits, blinking. */
  private mark(show: { solid: Solid; paint: Part["paint"]; pose: Pose }[]) {
    const parts = this.scenes[0];
    if (this.scene !== 0 || this.still || !this.typed || !parts.length) return;
    let on = -1;
    parts.forEach((p, i) => { if (p.wait <= 0.06) on = i; });
    const done = parts[parts.length - 1].v >= 1;
    if (done && (this.t * 1.5) % 1 > 0.5) return;
    const p = parts[Math.max(on, 0)];
    const q = p.pose({ t: this.t, s: 0.5, u: 0, look: { x: 0, y: 0 }, W: this.w, H: this.h, still: true });
    show.push({ solid: caret(), paint: GREEN, pose: { x: q.x + (on < 0 ? -30 : p.edge! + 70) * q.s, y: q.y - 330 * q.s, z: 0, rx: 0.06, ry: -0.17, rz: 0.262, s: q.s } });
  }

  private draw(show: { solid: Solid; paint: Part["paint"]; pose: Pose }[]) {
    const { gl } = this;
    const u = this.at.get(this.main)!;
    const all = (flat: number) => {
      gl.useProgram(this.main);
      gl.uniform2f(u.uSize, this.w, this.h);
      gl.uniform1f(u.uFlat, flat);
      gl.uniform1f(u.uTime, this.still ? 0 : this.t);
      gl.uniform2f(u.uLook, this.look.x, this.look.y);
      for (const { solid, paint, pose: p } of show) {
        const m = this.upload(solid);
        const [a, b, c, d, e, f] = [Math.cos(p.rx), Math.sin(p.rx), Math.cos(p.ry), Math.sin(p.ry), Math.cos(p.rz), Math.sin(p.rz)];
        // Rz * Ry * Rx, column by column.
        gl.uniformMatrix3fv(u.uR, false, [e * c, f * c, -d, e * d * b - f * a, f * d * b + e * a, c * b, e * d * a + f * b, f * d * a - e * b, c * a]);
        gl.uniform3f(u.uT, p.x, p.y, p.z);
        gl.uniform2f(u.uSy, p.s, p.sy ?? 1);
        gl.uniform3fv(u.uFace, paint.face);
        gl.uniform3fv(u.uSide, paint.side);
        gl.uniform1f(u.uMetal, paint.metal ?? 0);
        gl.bindVertexArray(m.vao);
        gl.drawElements(gl.TRIANGLES, m.n, gl.UNSIGNED_INT, 0);
      }
    };
    gl.disable(gl.BLEND);
    gl.disable(gl.DEPTH_TEST);
    gl.clearColor(0, 0, 0, 0);
    const [a, b, c, d] = this.bufs;
    const into = (q: Buf, k: number) => {
      gl.bindFramebuffer(gl.FRAMEBUFFER, q.fb);
      gl.viewport(0, 0, Math.ceil(this.w / k), Math.ceil(this.h / k));
    };
    into(a, 3);
    gl.clear(gl.COLOR_BUFFER_BIT);
    all(1);
    const ub = this.at.get(this.blur)!;
    gl.useProgram(this.blur);
    gl.uniform1i(ub.uMap, 0);
    gl.bindVertexArray(this.quad);
    gl.activeTexture(gl.TEXTURE0);
    const pass = (from: Buf, to: Buf, k: number, x: number, y: number) => {
      into(to, k);
      gl.bindTexture(gl.TEXTURE_2D, from.tex);
      gl.uniform2f(ub.uStep, x / this.w, y / this.h);
      gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_INT, 0);
    };
    const soft = this.small ? 0.6 : 1;
    pass(a, b, 3, 2.4 * soft, 0);
    pass(b, a, 3, 0, 2.4 * soft);
    pass(a, c, 12, 10 * soft, 0);
    pass(c, d, 12, 0, 10 * soft);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const us = this.at.get(this.shade)!;
    gl.useProgram(this.shade);
    gl.uniform1i(us.uMap, 0);
    gl.uniform1i(us.uWide, 1);
    gl.bindTexture(gl.TEXTURE_2D, a.tex);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, d.tex);
    gl.activeTexture(gl.TEXTURE0);
    gl.drawElements(gl.TRIANGLES, 6, gl.UNSIGNED_INT, 0);
    gl.enable(gl.DEPTH_TEST);
    all(0);
  }

  /** Draw one frame by hand. Used by tests. */
  step(dt: number) {
    this.frame(dt);
  }
  start() {
    if (this.raf || this.still) return;
    this.last = performance.now();
    let heavy = 0, seen = 0;
    const loop = (n: number) => {
      const gap = n - this.last;
      this.last = n;
      this.raf = requestAnimationFrame(loop);
      this.frame(Math.min(gap / 1000, 0.05));
      // If the device cannot keep up, draw fewer pixels rather than fewer frames.
      if (++seen > 40) {
        heavy += gap > 24 ? 1 : 0;
        if (seen === 100) {
          if (heavy > 25 && this.slow < 2) { this.slow++; this.size(); }
          heavy = 0;
          seen = 40;
        }
      }
    };
    this.raf = requestAnimationFrame(loop);
  }
  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }
}
