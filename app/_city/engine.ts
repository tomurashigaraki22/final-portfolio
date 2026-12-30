import {
  BackSide, BufferAttribute, BufferGeometry, CanvasTexture, Color, CubeCamera, CylinderGeometry, DepthTexture, ExtrudeGeometry, GLSL3, Group, HalfFloatType, ImageLoader,
  AdditiveBlending, InstancedBufferAttribute, InstancedBufferGeometry, LessEqualCompare, LessEqualDepth, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, NearestFilter, NoToneMapping,
  OrthographicCamera, Path, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, Shape, ShapeGeometry, Sphere, SphereGeometry, SRGBColorSpace, UnsignedByteType, UnsignedIntType, Vector2,
  Vector3, Vector4, WebGLCubeRenderTarget, WebGLRenderer, WebGLRenderTarget, type IUniform, type Object3D, type PerspectiveCamera as PCam, Texture,
} from "three";
import { OWL_BODY, OWL_PUPILS } from "./owl";
import { beamFrag, beamVert, bokehFrag, cityFrag, cityVert, depthFrag, depthVert, downFrag, finalFrag, owlFrag, prefilterFrag, quadVert, screenFrag, screenVert, skyFrag, skyVert, upFrag } from "./shaders";
import { HERO, METRE, SHOTS, cameraAt, shot } from "./story";
import { Builder, CHAIN, GLOW, HOME, MATTE, OWL, PITCH, PLOT, SHOPS, STRIP, STRIP_Z, chainBlock, crane, growCity, rng } from "./world";

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Light through the night. `t` is the shot number. */
type Light = { t: number; dir: [number, number]; key: number[]; zenith: number[]; horizon: number[]; fog: number[]; night: number; lights: number; stars: number; exp: number };
const M = shot("morning");
const LIGHTS: Light[] = [
  { t: 0, dir: [215, 38], key: [0.30, 0.40, 0.43], zenith: [0.006, 0.0115, 0.0145], horizon: [0.052, 0.076, 0.078], fog: [0.026, 0.038, 0.039], night: 1, lights: 1, stars: 1, exp: 2.05 },
  { t: M - 1.0, dir: [196, 44], key: [0.30, 0.40, 0.43], zenith: [0.006, 0.0115, 0.0145], horizon: [0.052, 0.076, 0.078], fog: [0.026, 0.038, 0.039], night: 1, lights: 1, stars: 1, exp: 2.05 },
  { t: M - 0.52, dir: [190, 46], key: [0, 0, 0], zenith: [0.035, 0.065, 0.09], horizon: [0.40, 0.27, 0.17], fog: [0.12, 0.105, 0.095], night: 0.6, lights: 0.8, stars: 0.2, exp: 1.25 },
  { t: M - 0.5, dir: [96, 3], key: [0, 0, 0], zenith: [0.035, 0.065, 0.09], horizon: [0.40, 0.27, 0.17], fog: [0.12, 0.105, 0.095], night: 0.6, lights: 0.8, stars: 0.2, exp: 1.25 },
  { t: M - 0.1, dir: [112, 10], key: [8.5, 4.0, 1.5], zenith: [0.09, 0.27, 0.56], horizon: [1.5, 0.78, 0.38], fog: [0.62, 0.45, 0.38], night: 0.1, lights: 0.3, stars: 0, exp: 0.86 },
  { t: M + 0.6, dir: [128, 20], key: [8.2, 5.2, 2.9], zenith: [0.10, 0.33, 0.70], horizon: [1.25, 0.92, 0.62], fog: [0.56, 0.55, 0.52], night: 0, lights: 0.08, stars: 0, exp: 0.72 },
  { t: M + 1, dir: [142, 28], key: [7.6, 5.8, 4.0], zenith: [0.11, 0.35, 0.74], horizon: [0.95, 0.96, 0.92], fog: [0.52, 0.57, 0.60], night: 0, lights: 0.03, stars: 0, exp: 0.7 },
];

export type Look = { small: boolean; screens: Record<"wallet" | "send" | "worldstreet" | "tsion", string>; shops: { src: string; name: string }[]; font: string };

/** Cuts the city into squares that share their vertices, so what is off screen is never drawn. */
function districts(all: BufferGeometry) {
  const p = all.attributes.position.array;
  const ix = all.index!.array;
  const by = new Map<string, number[]>();
  for (let i = 0; i < ix.length; i += 3) {
    const [a, b, c] = [ix[i] * 3, ix[i + 1] * 3, ix[i + 2] * 3];
    const span = Math.max(Math.abs(p[a] - p[b]), Math.abs(p[a + 2] - p[c + 2]));
    const key = span > 200 ? "ground" : `${Math.floor(p[a] / 72)},${Math.floor(p[a + 2] / 72)}`;
    let list = by.get(key);
    if (!list) by.set(key, (list = []));
    list.push(ix[i], ix[i + 1], ix[i + 2]);
  }
  return [...by.values()].map((list) => {
    const g = new BufferGeometry();
    for (const [k, v] of Object.entries(all.attributes)) g.setAttribute(k, v);
    g.setIndex(list);
    const lo = new Vector3(Infinity, Infinity, Infinity);
    const hi = lo.clone().negate();
    const v = new Vector3();
    for (const k of list) {
      v.fromArray(p, k * 3);
      lo.min(v);
      hi.max(v);
    }
    const mid = lo.clone().add(hi).multiplyScalar(0.5);
    g.boundingSphere = new Sphere(mid, mid.distanceTo(hi));
    return g;
  });
}

type Buffers = { main: WebGLRenderTarget; half: WebGLRenderTarget; blur: WebGLRenderTarget; chain: WebGLRenderTarget[] };

export class City {
  private r: WebGLRenderer;
  private scene = new Scene();
  private cam = new PerspectiveCamera(40, 1, 0.3, 900);
  private u: Record<string, IUniform>;
  private small: boolean;
  private raf = 0;
  private last = 0;
  private clock = 0;
  private want = 0;
  private now = -1;
  private pointer = new Vector2();
  private gaze = new Vector2();
  private size = new Vector2(1, 1);
  private quality = 1;
  private slow: number[] = [];
  private dead = false;
  private drawn = false;
  still = false;

  // Story switches, set from the page.
  fixed = false;
  private home = 0;
  private alarm = 0;
  private done = 0;
  private stare = 0;

  private cascades: { rt: WebGLRenderTarget; cam: OrthographicCamera }[] = [];
  private depthMat = new ShaderMaterial({ glslVersion: GLSL3, vertexShader: depthVert, fragmentShader: depthFrag, colorWrite: false });
  private cube: CubeCamera;
  /** Two reflections: one on show, one being drawn. They swap only when all six sides are done. */
  private cubes: WebGLCubeRenderTarget[];
  private shown = 0;
  private face = 0;
  private envKey = "";
  private noShadow: Object3D[] = [];
  private hiddenInProbe: Object3D[] = [];
  private people: Object3D[] = [];

  private blocks: Mesh[] = [];
  private jib!: Mesh;
  private pupils: Mesh[] = [];
  private owl!: Object3D;
  private owlU = { uColor: { value: new Color(0.012, 0.36, 0.145) }, uGlow: { value: 1 } };
  private eyeU = { uColor: { value: new Color(0.06, 1.15, 0.5) }, uGlow: { value: 1 } };
  private beams: Mesh[] = [];
  private screenOn: Record<string, IUniform> = {};

  private quad = new Mesh(new BufferGeometry().setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)));
  private flat = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  /** Two sets of buffers: a light one while the camera moves, a sharp one once it rests. */
  private moving?: Buffers;
  private resting?: Buffers;
  private restedFor = 0;
  private sharp = false;
  private pass: Record<"pre" | "bokeh" | "down" | "up" | "final", ShaderMaterial>;

  onReady?: () => void;

  constructor(canvas: HTMLCanvasElement, look: Look) {
    this.small = look.small;
    this.r = new WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance", stencil: false });
    this.r.toneMapping = NoToneMapping;
    this.r.autoClear = true;
    this.r.shadowMap.enabled = false;
    this.r.info.autoReset = false;
    // Asking the graphics card for shader errors makes the page wait for it.
    this.r.debug.checkShaderErrors = process.env.NODE_ENV !== "production";

    const res = this.small ? 1024 : 2048;
    for (let i = 0; i < 3; i++) {
      const depthTexture = new DepthTexture(res, res, UnsignedIntType);
      depthTexture.compareFunction = LessEqualCompare;
      depthTexture.minFilter = depthTexture.magFilter = LinearFilter;
      const rt = new WebGLRenderTarget(res, res, { depthTexture, type: UnsignedByteType, generateMipmaps: false });
      this.cascades.push({ rt, cam: new OrthographicCamera(-1, 1, 1, -1, 0, 1) });
    }
    this.cubes = [0, 1].map(() => new WebGLCubeRenderTarget(this.small ? 128 : 256, { type: HalfFloatType, generateMipmaps: true, minFilter: LinearMipmapLinearFilter }));
    this.cube = new CubeCamera(1, 700, this.cubes[0]);

    this.u = {
      uTime: { value: 0 }, uNight: { value: 1 }, uStars: { value: 1 },
      uKeyDir: { value: new Vector3() }, uKeyCol: { value: new Color() }, uZenith: { value: new Color() }, uHorizon: { value: new Color() }, uFog: { value: new Color() },
      uEnv: { value: null }, uEnvWas: { value: null }, uEnvMix: { value: 1 }, uProbe: { value: 0 },
      uShadow0: { value: this.cascades[0].rt.depthTexture }, uShadow1: { value: this.cascades[1].rt.depthTexture }, uShadow2: { value: this.cascades[2].rt.depthTexture },
      uShadowMat: { value: [new Matrix4(), new Matrix4(), new Matrix4()] }, uSplits: { value: new Vector3() }, uTexel: { value: new Vector4(1, 1, 1, 1 / res) },
      uCamDir: { value: new Vector3() }, uLights: { value: 1 }, uHome: { value: 0 }, uAlarm: { value: 0 }, uFixed: { value: 0 }, uGaze: { value: 0 },
      uHomeAt: { value: new Vector3() }, uSlot: { value: 0 }, uFloor: { value: HOME.floor }, uOwl: { value: new Vector3(OWL.x, 90, -45) },
      uPhoneAt: { value: new Vector3() }, uPhoneN: { value: new Vector3(0, 1, 0) },
    };

    this.build(look);

    const lens = { uDepth: { value: null }, uLens: { value: new Vector4(0.3, 900, 30, 0) } };
    const post = (fragmentShader: string, uniforms: Record<string, IUniform>) =>
      new ShaderMaterial({ glslVersion: GLSL3, vertexShader: quadVert, fragmentShader, uniforms: { uMap: { value: null }, uPx: { value: new Vector2() }, ...uniforms }, depthTest: false, depthWrite: false });
    this.pass = {
      pre: post(prefilterFrag, lens),
      bokeh: post(bokehFrag.replace(/STEP/g, this.small ? "1.7" : "1.15").replace("TAPS", this.small ? "34" : "80"), { uRad: { value: 12 } }),
      down: post(downFrag, { uFirst: { value: 0 } }),
      up: post(upFrag, {}),
      final: post(finalFrag, { ...lens, uBlur: { value: null }, uBloom: { value: null }, uExposure: { value: 1 }, uBloomAmt: { value: 0.1 }, uTime: this.u.uTime, uVig: { value: 0.9 }, uFade: { value: 1 }, uRes: { value: new Vector2() } }),
    };
    this.pass.up.blending = AdditiveBlending;
    this.quad.frustumCulled = false;
    this.resize();
  }

  private mat(vertexShader: string, fragmentShader: string, extra: Record<string, IUniform> = {}, defines = {}) {
    return new ShaderMaterial({ glslVersion: GLSL3, vertexShader, fragmentShader, uniforms: { ...this.u, ...extra }, defines });
  }

  private build(look: Look) {
    const { scene } = this;
    const city = this.mat(cityVert, cityFrag);
    const grown = growCity(this.small);
    this.u.uSlot.value = grown.home.slot;
    this.u.uHomeAt.value.set(grown.home.x, grown.home.y, grown.home.z);
    for (const g of districts(grown.geometry)) scene.add(new Mesh(g, city));

    const dome = new Mesh(new SphereGeometry(1, 24, 16), this.mat(skyVert, skyFrag));
    dome.material.side = BackSide;
    dome.material.depthWrite = false;
    dome.material.depthFunc = LessEqualDepth;
    dome.frustumCulled = false;
    dome.renderOrder = 5;
    scene.add(dome);
    this.noShadow.push(dome);

    const rand = rng(31);
    for (let k = 0; k < CHAIN.blocks; k++) {
      const m = new Mesh(chainBlock(rand(), (rand() - 0.5) * 1.4), city);
      m.rotation.y = (rand() - 0.5) * 0.09;
      m.position.set(CHAIN.x, 0, CHAIN.z);
      this.blocks.push(m);
      scene.add(m);
    }

    const { mast, jib } = crane();
    const m1 = new Mesh(mast, city);
    m1.position.set(PLOT.x + 5, 0, PLOT.z - 5);
    this.jib = new Mesh(jib, city);
    this.jib.position.set(PLOT.x + 5, 34, PLOT.z - 5);
    scene.add(m1, this.jib);

    this.cars(rand);
    this.sign();
    this.boards(look);
    this.crossing(look);
  }

  private cars(rand: () => number) {
    const b = new Builder();
    const paint: [number, number, number] = [0.06, 0.066, 0.072];
    b.tower({ x: 0, z: 0, w: 0.6, d: 1.42, y: 0.08, h: 0.19, r: 0.13, kind: MATTE, seed: 0, lit: 0, tint: paint, roof: paint });
    b.tower({ x: 0, z: -0.08, w: 0.52, d: 0.82, y: 0.27, h: 0.15, r: 0.12, taper: 0.26, kind: MATTE, seed: 0, lit: 0, tint: [0.012, 0.014, 0.016], roof: paint });
    for (const wx of [-0.27, 0.27]) for (const wz of [-0.44, 0.44]) b.box(wx, 0, wz, 0.07, 0.19, 0.2, [MATTE, 0, 1, 0], [0.012, 0.012, 0.012]);
    for (const s of [-0.19, 0.19]) {
      b.box(s, 0.17, 0.7, 0.13, 0.05, 0.03, [GLOW, 0, 1, 0], [9, 7.6, 5.6]);
      b.box(s, 0.18, -0.7, 0.15, 0.045, 0.03, [GLOW, 0, 1, 0], [5, 0.22, 0.1]);
    }
    const g = new InstancedBufferGeometry().copy(b.build() as InstancedBufferGeometry);
    const lanes: number[] = [];
    const n = this.small ? 170 : 420;
    for (let i = 0; i < n; i++) {
      const fwd = rand() < 0.5 ? 1 : -1;
      const ew = rand() < 0.35 ? 1 : 0;
      const road = (Math.floor(rand() * 13) - 6) * PITCH + 12;
      const z = (Math.floor(rand() * 14) - 9) * PITCH + 12;
      const lane = (rand() < 0.5 ? 0.95 : 2.4) * fwd;
      lanes.push(ew ? z + lane : road - lane, rand() * 600, fwd * (4 + rand() * 3.5), ew);
    }
    g.instanceCount = n;
    g.setAttribute("lane", new InstancedBufferAttribute(new Float32Array(lanes), 4));
    const cars = new Mesh(g, this.mat(cityVert, cityFrag, {}, { CARS: 1 }));
    cars.frustumCulled = false;
    this.scene.add(cars);
    this.noShadow.push(cars);
    this.hiddenInProbe.push(cars);
  }

  /** The owl on the roof: the WatchUp mark, cut from metal and lit from inside. */
  private sign() {
    const S = 13 / 1379;
    const at = (x: number, y: number) => new Vector2((x - 689) * S, (481 - y) * S);
    const loops = (d: string) =>
      d.split("Z").filter((s) => s.trim()).map((part) => part.match(/-?\d+(\.\d+)?/g)!.map(Number).reduce<Vector2[]>((a, _, i, n) => (i % 2 ? a : [...a, at(n[i], n[i + 1])]), []));
    const area = (p: Vector2[]) => p.reduce((s, a, i) => s + a.x * p[(i + 1) % p.length].y - p[(i + 1) % p.length].x * a.y, 0) / 2;
    const [outer, ...holes] = loops(OWL_BODY).sort((a, b) => Math.abs(area(b)) - Math.abs(area(a)));
    const body = new Shape(outer);
    body.holes.push(...holes.map((h) => new Path(h)));
    const cut = { bevelEnabled: true, bevelSize: 0.05, bevelThickness: 0.06, bevelSegments: 2, curveSegments: 1 };
    const owl = new Mesh(new ExtrudeGeometry(body, { depth: 0.7, ...cut }), this.mat(screenVert, owlFrag, this.owlU));
    owl.position.set(OWL.x, 90, -45.4);
    this.scene.add(owl);
    this.owl = owl;
    for (const d of OWL_PUPILS) {
      const [pts] = loops(d);
      const c = pts.reduce((a, p) => a.add(p), new Vector2()).divideScalar(pts.length);
      const m = new Mesh(new ExtrudeGeometry(new Shape(pts.map((p) => p.clone().sub(c))), { depth: 0.6, ...cut }), this.mat(screenVert, owlFrag, this.eyeU));
      m.position.set(c.x, c.y, 0.2);
      m.userData.home = m.position.clone();
      owl.add(m);
      this.pupils.push(m);

      // One beam from each eye, meeting at the window.
      const from = owl.position.clone().add(new Vector3(c.x, c.y, 1.1));
      const to = (this.u.uHomeAt.value as Vector3).clone().add(new Vector3(0, 0.5, 0));
      const len = from.distanceTo(to);
      const cone = new CylinderGeometry(1.6, 0.75, len, 40, 1, true);
      const beam = new Mesh(cone, new ShaderMaterial({ glslVersion: GLSL3, vertexShader: beamVert, fragmentShader: beamFrag, uniforms: this.u, transparent: true, blending: AdditiveBlending, depthWrite: false, side: 2 }));
      beam.position.copy(from).lerp(to, 0.5);
      beam.quaternion.setFromUnitVectors(new Vector3(0, 1, 0), to.clone().sub(from).normalize());
      beam.renderOrder = 9;
      beam.frustumCulled = false;
      this.scene.add(beam);
      this.beams.push(beam);
      this.noShadow.push(beam);
      this.hiddenInProbe.push(beam);
    }
  }

  /** People waiting to cross, each lit by their own phone. */
  /** Decoded away from the page, so a big picture never holds up a frame. */
  private picture(src: string, sharpness: number, widest = 1600) {
    const t = new Texture();
    t.colorSpace = SRGBColorSpace;
    t.anisotropy = sharpness;
    const show = (image: ImageBitmap | HTMLImageElement, flipY: boolean) => {
      if (this.dead) return;
      t.image = image;
      t.flipY = flipY;
      if (!this.still) return void this.fresh.push(t);
      t.needsUpdate = true;
      this.frame(0);
    };
    fetch(src)
      .then((res) => (res.ok ? res.blob() : Promise.reject(new Error(src))))
      .then(async (blob) => {
        const as: ImageBitmapOptions = { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" };
        const full = await createImageBitmap(blob, as);
        if (full.width <= widest) return full;
        full.close();
        return createImageBitmap(blob, { ...as, resizeWidth: widest, resizeQuality: "high" });
      })
      .then((image) => show(image, false))
      .catch(() => new ImageLoader().load(src, (image) => show(image, true)));
    return t;
  }

  private async crossing(look: Look) {
    // Packed by scripts/people.mjs: every stream is stored as differences, then gzipped.
    const res = await fetch("/city/people.gz").catch(() => null);
    if (!res?.ok || !res.body) return;
    const raw = await new Response(res.body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
    if (this.dead) return;
    const n = new Uint32Array(raw, 0, 1)[0];
    const head = new Uint32Array(raw, 4, n * 2);
    let o = 4 + n * 8;
    const shapes: BufferGeometry[] = [];
    const data = new Uint8Array(raw);
    const plane = (size: number) => {
      const out = new Int32Array(size);
      for (let k = 0, sum = 0; k < size; k++) {
        const z = data[o + k] | (data[o + size + k] << 8);
        out[k] = sum += z & 1 ? -(z + 1) / 2 : z / 2;
      }
      o += size * 2;
      return out;
    };
    for (let i = 0; i < n; i++) {
      const [v, quads] = [head[i * 2], head[i * 2 + 1]];
      const g = new BufferGeometry();
      const pos = new Float32Array(v * 3);
      for (let a = 0; a < 3; a++) {
        const d = plane(v);
        for (let k = 0; k < v; k++) pos[k * 3 + a] = d[k] / 4000;
      }
      const bytes = (size: number) => {
        const out = new Uint8Array(v * size);
        for (let a = 0; a < size; a++) {
          for (let k = 0, sum = 0; k < v; k++) out[k * size + a] = sum = (sum + data[o + k]) & 255;
          o += v;
        }
        return out;
      };
      const normal = new Int8Array(bytes(3).buffer);
      const skin = bytes(4);
      const stuff = bytes(1);
      const q = [0, 1, 2, 3].map(() => plane(quads));
      const ix = new Uint32Array(quads * 6);
      for (let k = 0; k < quads; k++) {
        const a = q[0][k];
        const [b, c, e] = [a + q[1][k], a + q[2][k], a + q[3][k]];
        ix.set([a, b, c, a, c, e], k * 6);
      }
      g.setAttribute("position", new BufferAttribute(pos, 3));
      g.setAttribute("normal", new BufferAttribute(normal, 3, true));
      g.setAttribute("skin", new BufferAttribute(skin, 4, true));
      g.setAttribute("stuff", new BufferAttribute(stuff, 1));
      g.setIndex(new BufferAttribute(ix, 1));
      shapes.push(g);
      // Unpack one at a time, so the page never stops to do it.
      await new Promise((ok) => setTimeout(ok, 24));
      if (this.dead) return;
    }
    const tex = [look.screens.wallet, look.screens.send].map((src) => this.picture(src, 16));
    const slab = (w: number, h: number, r: number) => {
      const s = new Shape();
      s.moveTo(-w + r, -h).lineTo(w - r, -h).absarc(w - r, -h + r, r, -Math.PI / 2, 0).lineTo(w, h - r).absarc(w - r, h - r, r, 0, Math.PI / 2).lineTo(-w + r, h).absarc(-w + r, h - r, r, Math.PI / 2, Math.PI).lineTo(-w, -h + r).absarc(-w + r, -h + r, r, Math.PI, Math.PI * 1.5);
      return s;
    };
    const glassShape = new ShapeGeometry(slab(0.0352, 0.0752, 0.0085), 8);
    const p = glassShape.attributes.position;
    const uv = glassShape.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / 0.0704 + 0.5, p.getY(i) / 0.1504 + 0.5);
    const shell = new ExtrudeGeometry(slab(0.0362, 0.0762, 0.0095), { depth: 0.0055, bevelEnabled: true, bevelSize: 0.0012, bevelThickness: 0.0012, bevelSegments: 3, curveSegments: 8 });
    // who, x, z (metres from the first person), which way they face
    const cast: [number, number, number, number][] = [
      [0, 0, 0, 0], [1, -0.82, 0.12, 0.16], [2, 1.02, -0.12, -0.22], [3, -1.75, -0.1, 0.06], [5, 1.95, 0.35, -0.12], [4, -0.5, -5.2, Math.PI - 0.12],
      [5, -1.5, -12.6, Math.PI + 0.2], [1, 0.4, -12.9, Math.PI - 0.1], [3, 2.4, -12.7, Math.PI], [4, 3.4, 1.4, -1.5],
    ];
    // And a few outside the shops.
    for (const [who, sx, sz, turn] of [[4, -117, 101.2, 1.4], [3, -104.5, 100.2, 0.2], [2, -103.7, 100.4, -0.3], [4, -91, 101.8, -1.5], [5, -77.5, 100, 0.1], [1, -119.2, 99.8, 0.3], [0, -89.500, 100, 0]]) cast.push([who, (sx - HERO[0]) / METRE, (sz - HERO[2]) / METRE, turn]);
    for (const [who, x, z, turn] of cast) {
      const g = new Group();
      g.position.set(HERO[0] + x * METRE, 0, HERO[2] + z * METRE);
      g.rotation.y = turn;
      g.scale.setScalar(METRE);
      const phone = new Group();
      phone.position.set(0, 1.25, -0.37);
      phone.quaternion.setFromRotationMatrix(new Matrix4().makeBasis(new Vector3(1, 0, 0), new Vector3(0, 0.613, -0.79), new Vector3(0, 0.79, 0.613)));
      g.add(phone);
      g.updateMatrixWorld(true);
      const at = phone.localToWorld(new Vector3(0, 0, 0.01));
      const facing = phone.localToWorld(new Vector3(0, 0, 1)).sub(phone.localToWorld(new Vector3())).normalize();
      const mat = new ShaderMaterial({ glslVersion: GLSL3, vertexShader: cityVert, fragmentShader: cityFrag, uniforms: { ...this.u, uPhoneAt: { value: at }, uPhoneN: { value: facing } }, defines: { PERSON: 1 } });
      g.add(new Mesh(shapes[who], mat));
      const back = new Mesh(shell, this.mat(screenVert, owlFrag, { uColor: { value: new Color(0, 0, 0) }, uGlow: { value: 0 } }));
      back.position.z = -0.0079;
      const face = new Mesh(glassShape, this.mat(screenVert, screenFrag, { uMap: { value: tex[who ? who % 2 : 0] }, uCrop: { value: new Vector2(1, 1) }, uGain: { value: 0.62 }, uAlpha: { value: 0 }, uOn: { value: 1 } }));
      face.position.z = 0.0004;
      phone.add(back, face);
      this.scene.add(g);
      this.people.push(g);
      this.hiddenInProbe.push(g);
    }
    // Prepare every material now, so nothing stutters the first time it is seen.
    // The rehearsal waits for that, or it would force the work to happen at once.
    // Aimed at a buffer, because shaders for the screen itself are a different build.
    this.r.setRenderTarget(this.nook);
    const ready = this.r.compileAsync(this.scene, this.cam).catch(() => {});
    this.r.setRenderTarget(null);
    ready.then(() => (this.coming = [...this.people]));
    if (this.still) this.frame(0);
  }

  /** Draw each person once, out of sight, so the first real sight of them costs nothing. */
  private rehearse() {
    // Pictures first, one a frame.
    const t = this.fresh.shift();
    if (t) {
      t.needsUpdate = true;
      return this.r.initTexture(t);
    }
    const g = this.coming.pop();
    if (!g) return;
    const eye = new PerspectiveCamera(60, 1, 0.01, 10);
    eye.position.copy(g.position).add(new Vector3(0, 0.4, 1.2));
    eye.lookAt(g.position.x, 0.3, g.position.z);
    eye.updateMatrixWorld();
    g.visible = true;
    this.r.setRenderTarget(this.nook);
    this.r.render(g, eye);
    this.r.setRenderTarget(null);
    if (!this.coming.length) this.nook.dispose();
  }

  /** Real product screens, hung on the buildings. */
  private boards(look: Look) {
    const tex = (src: string) => this.picture(src, 8);
    const frame = this.mat(cityVert, cityFrag);
    const board = (map: Texture, x: number, y: number, z: number, w: number, h: number, crop: number, id: string, gain = 1.7, alpha = 0) => {
      const on = (this.screenOn[id] ??= { value: 1 });
      const m = new Mesh(new PlaneGeometry(w, h), this.mat(screenVert, screenFrag, { uMap: { value: map }, uCrop: { value: new Vector2(1, crop) }, uGain: { value: gain }, uAlpha: { value: alpha }, uOn: on }));
      m.position.set(x, y, z);
      this.scene.add(m);
      this.noShadow.push(m);
      if (!alpha) {
        const b = new Builder();
        const e = 0.012 * Math.max(w, h) + 0.02;
        b.box(0, -h / 2 - e, 0, w + e * 2, h + e * 2, 0.3, [MATTE, 0, 1, 0], [0.03, 0.032, 0.035]);
        const f = new Mesh(b.build(), frame);
        f.position.set(x, y, z - 0.17);
        this.scene.add(f);
      }
    };
    const front = STRIP_Z + 6.5 + 0.45;
    const [a, b, c] = STRIP;
    board(tex(look.screens.wallet), a.x - 3.1, 26, front, 5.6, 11.9, 1, "wallet");
    board(tex(look.screens.send), a.x + 3.1, 26, front, 5.6, 11.9, 1, "wallet");
    board(tex(look.screens.worldstreet), b.x, 33, front, 15.4, 9.63, 1, "worldstreet");
    board(tex(look.screens.tsion), c.x, 28, front, 15.4, 9.63, 1, "tsion", 2.6);

    look.shops.forEach((s, i) => {
      const x = SHOPS.x + i * SHOPS.step;
      board(tex(s.src), x, 1.12, SHOPS.z - 0.32, 2.72, 1.7, 1, "shops", 1.3);
      const cv = document.createElement("canvas");
      cv.width = 1024;
      cv.height = 128;
      const g = cv.getContext("2d")!;
      g.font = `600 92px ${look.font}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillStyle = "#fff6e6";
      g.fillText(s.name, 512, 68);
      const t = new CanvasTexture(cv);
      t.colorSpace = SRGBColorSpace;
      t.anisotropy = 8;
      board(t, x, 2.75, SHOPS.z - 0.3, 6.4, 0.8, 1, "shops", 2.1, 1);
    });
  }

  private buffers(scale: number, samples = 4): Buffers {
    const W = Math.max(2, Math.round(this.size.x * scale));
    const H = Math.max(2, Math.round(this.size.y * scale));
    const depthTexture = new DepthTexture(W, H, UnsignedIntType);
    depthTexture.minFilter = depthTexture.magFilter = NearestFilter;
    const plain = { type: HalfFloatType, depthBuffer: false };
    const chain: WebGLRenderTarget[] = [];
    for (let i = 0, a = W >> 2, b = H >> 2; i < 6 && Math.min(a, b) > 8; i++, a >>= 1, b >>= 1) chain.push(new WebGLRenderTarget(a, b, plain));
    return {
      main: new WebGLRenderTarget(W, H, { type: HalfFloatType, depthTexture, samples }),
      half: new WebGLRenderTarget(W >> 1, H >> 1, plain),
      blur: new WebGLRenderTarget(W >> 1, H >> 1, plain),
      chain,
    };
  }
  private drop(b?: Buffers) {
    if (b) [b.main, b.half, b.blur, ...b.chain].forEach((t) => {
      t.depthTexture?.dispose();
      t.dispose();
    });
  }
  /** The share of full sharpness used while moving. */
  private get pace() {
    return Math.min(1, Math.sqrt((this.small ? 0.8e6 : 1.7e6) / (this.size.x * this.size.y))) * this.quality;
  }
  resize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    // Full sharpness, up to about 3.6 million pixels.
    const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt((this.small ? 1.6e6 : 3.6e6) / (w * h)));
    this.r.setPixelRatio(1);
    this.size.set(Math.max(2, Math.floor(w * dpr)), Math.max(2, Math.floor(h * dpr)));
    this.r.setSize(this.size.x, this.size.y, false);
    this.cam.aspect = w / h;
    this.drop(this.moving);
    this.drop(this.resting);
    this.moving = this.resting = undefined;
    this.now = -1;
  }

  /** `t` counts shots: 3.5 is halfway through the fourth section. */
  scroll(t: number) {
    this.want = t;
    if (this.still) this.frame(0);
  }
  point(x: number, y: number) {
    this.pointer.set(x, y);
  }

  private light(t: number) {
    let i = LIGHTS.findIndex((l) => l.t > t);
    if (i < 0) i = LIGHTS.length - 1;
    const a = LIGHTS[Math.max(0, i - 1)];
    const b = LIGHTS[i];
    const f = a === b ? 0 : clamp((t - a.t) / (b.t - a.t));
    const az = (mix(a.dir[0], b.dir[0], f) * Math.PI) / 180;
    const el = (mix(a.dir[1], b.dir[1], f) * Math.PI) / 180;
    const u = this.u;
    u.uKeyDir.value.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
    const col = (c: Color, x: number[], y: number[]) => c.setRGB(mix(x[0], y[0], f), mix(x[1], y[1], f), mix(x[2], y[2], f));
    col(u.uKeyCol.value, a.key, b.key);
    col(u.uZenith.value, a.zenith, b.zenith);
    col(u.uHorizon.value, a.horizon, b.horizon);
    col(u.uFog.value, a.fog, b.fog);
    u.uNight.value = mix(a.night, b.night, f);
    u.uLights.value = mix(a.lights, b.lights, f);
    u.uStars.value = mix(a.stars, b.stars, f);
    this.pass.final.uniforms.uExposure.value = mix(a.exp, b.exp, f);
  }

  private va = new Vector3();
  private vb = new Vector3();
  private vc = new Vector3();
  private aim = new Vector3();

  private place(t: number) {
    const upright = this.cam.aspect < 0.9;
    const pos = this.va;
    const look = this.aim;
    const { focus, open, fov, shift: s } = cameraAt(t, upright, pos, look);
    const c = this.cam;
    c.position.copy(pos);
    if (!this.still) {
      // Someone holding a camera, near or far.
      const reach = clamp(focus * 0.012, 0.0004, 0.9);
      c.position.x += this.gaze.x * reach + Math.sin(this.clock * 0.31) * reach * 0.12;
      c.position.y += -this.gaze.y * reach * 0.6 + Math.sin(this.clock * 0.23) * reach * 0.12;
    }
    c.lookAt(look);
    c.fov = fov;
    const { x: W, y: H } = this.size;
    if (upright) c.setViewOffset(W, H, 0, H * 0.17, W, H);
    else c.setViewOffset(W, H, -W * s, H * 0.02, W, H);
    c.near = clamp(focus * 0.04, 0.006, 0.3);
    c.updateProjectionMatrix();
    c.updateMatrixWorld();
    this.pass.final.uniforms.uLens.value.set(c.near, c.far, focus, open);
    c.getWorldDirection(this.u.uCamDir.value);
    // An open lens melts the stars away.
    this.u.uStars.value *= clamp(1.25 - open * 3.2);
    return { pos, look, focus };
  }

  private corner = new Vector3();
  private inv = new Matrix4();
  private bias = new Matrix4().set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
  /** People still waiting for their first, unseen drawing. */
  private coming: Object3D[] = [];
  /** Pictures that have arrived but are not on the graphics card yet. */
  private fresh: Texture[] = [];
  private nook = new WebGLRenderTarget(8, 8, { type: HalfFloatType });
  private near(o: Object3D) {
    return o.position.distanceTo(this.cam.position) < 70;
  }
  private tick = 0;
  /** Near shadows are redrawn every frame, the far ones take turns. */
  private shadows(focus: number) {
    const all = !this.drawn || this.still;
    const n = this.tick++;
    // In steps, so shadows hold still instead of breathing with the lens.
    const f = 2 ** (Math.round(Math.log2(focus) * 2) / 2);
    const splits = [clamp(f * 1.6, 1.1, 60), clamp(f * 5, 12, 150), 420];
    const cam = this.cam;
    const dir = this.u.uKeyDir.value as Vector3;
    if ((this.u.uKeyCol.value as Color).r < 0.004) return;
    const near = cam.near;
    this.inv.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse);
    const e = cam.position;
    splits.forEach((far, i) => {
      if (!all && ((i === 1 && n % 2) || (i === 2 && n % 4))) return;
      (this.u.uSplits.value as Vector3).setComponent(i, far);
      const c0 = i ? splits[i - 1] * 0.9 : near;
      // A sphere round this slice of the view, so the map never changes size as the camera turns.
      const mid = this.vc.set(0, 0, 0);
      const pts: Vector3[] = [];
      for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [c0, far]) {
        this.corner.set(x, y, 0.5).applyMatrix4(this.inv).sub(e);
        const p = this.corner.multiplyScalar(z / this.corner.dot(this.u.uCamDir.value)).add(e).clone();
        pts.push(p);
        mid.add(p);
      }
      mid.multiplyScalar(1 / 8);
      const rad = 2 ** (Math.ceil(Math.log2(Math.max(...pts.map((p) => p.distanceTo(mid)))) * 4) / 4);
      const k = this.cascades[i];
      const size = k.rt.width;
      k.cam.up.set(0, 1, 0);
      k.cam.position.copy(mid).addScaledVector(dir, 500);
      k.cam.lookAt(mid);
      k.cam.updateMatrixWorld();
      // Snap to whole texels so edges do not crawl.
      const step = (rad * 2) / size;
      const local = mid.clone().applyMatrix4(this.inv.copy(k.cam.matrixWorld).invert());
      const dx = local.x - Math.round(local.x / step) * step;
      const dy = local.y - Math.round(local.y / step) * step;
      k.cam.left = -rad - dx;
      k.cam.right = rad - dx;
      k.cam.top = rad - dy;
      k.cam.bottom = -rad - dy;
      k.cam.near = 1;
      k.cam.far = 500 + rad + 260;
      k.cam.updateProjectionMatrix();
      k.cam.matrixWorldInverse.copy(k.cam.matrixWorld).invert();
      this.u.uShadowMat.value[i].multiplyMatrices(this.bias, k.cam.projectionMatrix).multiply(k.cam.matrixWorldInverse);
      (this.u.uTexel.value as Vector4).setComponent(i, step);
      this.inv.multiplyMatrices(cam.matrixWorld, cam.projectionMatrixInverse);
      // A person's shadow is too small to see at a distance.
      this.people.forEach((g) => (g.visible = i < 2 && this.near(g)));
      this.r.setRenderTarget(k.rt);
      this.r.render(this.scene, k.cam);
    });
  }

  private probe(pos: Vector3, look: Vector3, focus: number, all: boolean) {
    if (all || this.face === 0) {
      const at = this.vb.copy(look).sub(pos).normalize().multiplyScalar(Math.min(focus * 0.45, 14)).add(pos);
      at.y = Math.max(at.y, 5);
      this.cube.position.copy(at);
      this.cube.updateMatrixWorld();
    }
    this.u.uProbe.value = 1;
    this.u.uEnv.value = null;
    this.u.uEnvWas.value = null;
    this.hiddenInProbe.forEach((o) => (o.visible = false));
    const draw = this.cubes[all ? this.shown : 1 - this.shown];
    this.cube.renderTarget = draw;
    if (all) this.cube.update(this.r, this.scene);
    else {
      const tex = draw.texture;
      const mips = tex.generateMipmaps;
      tex.generateMipmaps = this.face === 5;
      this.r.setRenderTarget(draw, this.face);
      this.r.render(this.scene, this.cube.children[this.face] as PCam);
      tex.generateMipmaps = mips;
      this.face = (this.face + 1) % 6;
      if (!this.face) {
        this.shown = 1 - this.shown;
        this.u.uEnvMix.value = 0;
      }
    }
    this.hiddenInProbe.forEach((o) => (o.visible = true));
    this.people.forEach((g) => (g.visible = this.near(g)));
    this.u.uProbe.value = 0;
    this.u.uEnv.value = this.cubes[this.shown].texture;
    this.u.uEnvWas.value = this.cubes[1 - this.shown].texture;
  }

  private act(t: number, dt: number) {
    const ease = (v: number, to: number, k: number) => (this.still ? to : v + (to - v) * (1 - Math.exp(-dt * k)));
    const dark = shot("dark");
    const down = t >= dark + 0.06 && !this.fixed;
    const lit = t > 0.62 && !down;
    this.home = ease(this.home, lit ? 1 : 0, lit ? 5 : 3.2);
    this.alarm = ease(this.alarm, down ? 1 : 0, 4);
    this.done = ease(this.done, this.fixed && t < shot("chain") ? 1 : 0, 4);
    const awake = t > shot("owl") + 0.02;
    this.stare = ease(this.stare, awake && down && t < shot("fix") + 0.8 ? 1 : 0, 2.2);
    this.u.uHome.value = this.home;
    this.u.uAlarm.value = this.alarm;
    this.u.uFixed.value = this.done;
    this.u.uGaze.value = this.stare * smooth(shot("owl") + 0.3, shot("owl") + 0.8, t);

    // Asleep until something breaks. Afterwards it blinks and follows the pointer.
    const wake = smooth(shot("owl") + 0.0, shot("owl") + 0.22, t);
    const beat = this.clock % 5.2;
    const blink = !this.still && wake > 0.9 && beat < 0.16 ? Math.abs(beat - 0.08) / 0.08 : 1;
    const day = this.u.uNight.value as number;
    this.owlU.uGlow.value = mix(0.55, mix(0.2, 1, wake), day);
    this.eyeU.uGlow.value = mix(0.7, 1, day);
    const atWindow = this.stare;
    this.pupils.forEach((p) => {
      const h = p.userData.home as Vector3;
      p.scale.y = Math.max(0.045, mix(0.045, 1, wake) * blink);
      p.position.set(h.x + mix(this.gaze.x * 0.42, 0.5, atWindow), h.y + mix(-this.gaze.y * 0.36, -0.42, atWindow) - (1 - p.scale.y) * 0.25, h.z);
    });

    // The chain: each block lands on the last.
    const c = shot("chain");
    const grow = t < c - 0.6 || t > c + 1.2 ? CHAIN.blocks : 3 + clamp((t - c + 0.32) / 0.72) * (CHAIN.blocks - 2.4);
    this.blocks.forEach((b, k) => {
      const f = clamp(grow - k);
      const drop = 1 - f;
      b.position.y = 0.35 + k * (CHAIN.tall + CHAIN.gap) + drop * drop * 26;
      b.rotation.x = drop * drop * 0.05;
      b.visible = f > 0.001;
    });
    this.jib.rotation.y = 0.7 + (this.still ? 0 : Math.sin(this.clock * 0.07) * 0.5);
  }

  private blit(mat: ShaderMaterial, to: WebGLRenderTarget | null) {
    this.quad.material = mat;
    this.r.setRenderTarget(to);
    this.r.render(this.quad, this.flat);
  }

  frame(dt: number) {
    if (this.dead) return;
    this.clock += dt;
    this.u.uTime.value = this.clock;
    this.now = this.now < 0 || this.still ? this.want : this.now + (this.want - this.now) * (1 - Math.exp(-dt * 5.5));
    this.gaze.lerp(this.pointer, 1 - Math.exp(-dt * 3));
    const t = clamp(this.now, 0, SHOTS.length - 0.001);
    this.light(t);
    this.act(t, dt);
    const { pos, look, focus } = this.place(t);

    // Shadow casters only: the sky, beams and screens do not count.
    const { r, scene } = this;
    this.noShadow.forEach((o) => (o.visible = false));
    scene.overrideMaterial = this.depthMat;
    this.shadows(focus);
    scene.overrideMaterial = null;
    this.people.forEach((g) => (g.visible = this.near(g)));
    this.noShadow.forEach((o) => (o.visible = true));

    if (this.drawn) this.rehearse();
    const key = `${Math.round(t * 60)}`;
    if (!this.drawn || this.still) this.probe(pos, look, focus, true);
    else if ((this.u.uEnvMix.value as number) < 1) this.u.uEnvMix.value = Math.min(1, (this.u.uEnvMix.value as number) + 0.08);
    else if (key !== this.envKey || this.face !== 0) {
      this.probe(pos, look, focus, false);
      this.envKey = key;
    }

    this.beams.forEach((b) => (b.visible = this.u.uGaze.value > 0.003));
    const calm = this.still || Math.abs(this.want - this.now) < 0.0012;
    this.restedFor = calm ? this.restedFor + dt : 0;
    const sharp = this.pace > 0.98 || this.still || this.restedFor > 0.35;
    const buf = sharp ? (this.resting ??= this.buffers(1)) : (this.moving ??= this.buffers(this.pace, 2));
    this.sharp = sharp;
    r.setRenderTarget(buf.main);
    r.render(scene, this.cam);

    const { pre, bokeh, down, up, final } = this.pass;
    const depth = buf.main.depthTexture;
    pre.uniforms.uDepth.value = depth;
    final.uniforms.uDepth.value = depth;
    pre.uniforms.uMap.value = buf.main.texture;
    pre.uniforms.uPx.value.set(1 / buf.main.width, 1 / buf.main.height);
    this.blit(pre, buf.half);
    bokeh.uniforms.uMap.value = buf.half.texture;
    bokeh.uniforms.uPx.value.set(1 / buf.half.width, 1 / buf.half.height);
    bokeh.uniforms.uRad.value = clamp(buf.half.height * 0.024, 5, this.small ? 9 : 14);
    this.blit(bokeh, buf.blur);

    let src: WebGLRenderTarget = buf.blur;
    buf.chain.forEach((to, i) => {
      down.uniforms.uMap.value = src.texture;
      down.uniforms.uPx.value.set(1 / src.width, 1 / src.height);
      down.uniforms.uFirst.value = i ? 0 : 1;
      this.blit(down, to);
      src = to;
    });
    r.autoClear = false;
    for (let i = buf.chain.length - 1; i > 0; i--) {
      up.uniforms.uMap.value = buf.chain[i].texture;
      up.uniforms.uPx.value.set(1 / buf.chain[i].width, 1 / buf.chain[i].height);
      this.blit(up, buf.chain[i - 1]);
    }
    r.autoClear = true;
    final.uniforms.uMap.value = buf.main.texture;
    final.uniforms.uBlur.value = buf.blur.texture;
    final.uniforms.uBloom.value = buf.chain[0].texture;
    this.blit(final, null);

    if (!this.drawn) {
      this.drawn = true;
      this.onReady?.();
    }
  }

  start() {
    this.last = performance.now();
    const loop = (ms: number) => {
      if (this.dead) return;
      this.raf = requestAnimationFrame(loop);
      const gap = ms - this.last;
      // Nothing much moves while you read, so half the frames will do.
      if (this.sharp && gap < 30 && Math.abs(this.want - this.now) < 0.0012) return;
      this.last = ms;
      this.frame(clamp(gap / 1000, 0, 0.1));
      this.tune(gap);
    };
    this.raf = requestAnimationFrame(loop);
  }
  /** Trades sharpness for smoothness on slower machines. */
  private tune(gap: number) {
    // Resting frames are drawn at full size, so they say nothing about scrolling.
    if (gap > 250 || this.sharp) return;
    this.slow.push(gap);
    if (this.slow.length < 50) return;
    const mid = this.slow.sort((a, b) => a - b)[25];
    this.slow = [];
    if (mid > 21 && this.quality > 0.6) {
      this.quality = Math.max(0.6, this.quality * (mid > 33 ? 0.72 : 0.86));
      this.drop(this.moving);
      this.moving = undefined;
    }
  }
  stop() {
    cancelAnimationFrame(this.raf);
  }
  stats() {
    this.r.info.reset();
    this.frame(0);
    return { tris: this.r.info.render.triangles, calls: this.r.info.render.calls, quality: this.quality, size: this.size.toArray(), t: this.now };
  }
  dispose() {
    this.dead = true;
    this.stop();
    this.r.dispose();
  }
}
