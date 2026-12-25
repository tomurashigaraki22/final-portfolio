import {
  COUNT,
  NODES,
  formations,
  frameRect,
  noise,
  scanY,
  votedAt,
  type Cell,
  type FormationName,
  type Scene,
} from "./formations";

export type Colors = { ground: string; ink: string; mid: string };

type Chapter = Colors & {
  el: HTMLElement;
  formation: FormationName;
  shot: HTMLElement | null;
  top: number;
  height: number;
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** These hold still and face the viewer; everything else has depth. */
const FLAT = new Set<FormationName>(["frame", "strip"]);

const blank = (): Cell => ({ x: 0, y: 0, w: 0, h: 0, r: 0, tone: 0 });

export type Engine = {
  setMessage: (bytes: Uint8Array, bits: number[]) => void;
  destroy: () => void;
};

export function startEngine({
  root,
  canvas,
  stageProbe,
  nav,
  onChapter,
}: {
  root: HTMLElement;
  canvas: HTMLCanvasElement;
  /** An invisible element laid out by CSS; the squares live inside its box. */
  stageProbe: HTMLElement;
  nav: HTMLElement;
  onChapter: (index: number) => void;
}): Engine {
  const g = canvas.getContext("2d")!;
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const pointer = { x: 0, y: 0, on: false };
  const viewport = { w: 0, h: 0 };
  let bytes = new Uint8Array(32);
  let bits: number[] = new Array(COUNT).fill(0);
  // Fingerprint changes ripple through instead of snapping.
  const level = new Float32Array(COUNT);
  let settling = true;

  let chapters: Chapter[] = [];
  let probe = { x: 0, y: 0, w: 0, h: 0 };
  let navBottom = 0;
  let stacked = false;
  let vh = 1;
  let dirty = true;
  let lastY = -1;
  let current = -1;
  let raf = 0;
  let yaw = 0;
  let pitch = 0;

  const measure = () => {
    const dpr = Math.min(2, devicePixelRatio || 1);
    viewport.w = document.documentElement.clientWidth;
    viewport.h = innerHeight;
    canvas.width = Math.round(viewport.w * dpr);
    canvas.height = Math.round(viewport.h * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);

    const r = stageProbe.getBoundingClientRect();
    probe = { x: r.x, y: r.y, w: r.width, h: r.height };
    stacked = getComputedStyle(stageProbe).getPropertyValue("--stacked").trim() === "1";
    navBottom = nav.getBoundingClientRect().bottom;

    chapters = Array.from(root.querySelectorAll<HTMLElement>("[data-chapter]")).map((el) => {
      const css = getComputedStyle(el);
      const box = el.getBoundingClientRect();
      return {
        el,
        formation: el.dataset.formation as FormationName,
        shot: document.querySelector<HTMLElement>(`[data-shot="${el.id}"]`),
        ground: css.getPropertyValue("--ground").trim(),
        ink: css.getPropertyValue("--ink").trim(),
        mid: css.getPropertyValue("--mid").trim(),
        top: box.top + scrollY,
        height: box.height,
      };
    });
    vh = viewport.h;

    const f = frameRect(probe);
    for (const c of chapters) {
      if (!c.shot) continue;
      c.shot.style.left = `${f.x}px`;
      c.shot.style.top = `${f.y}px`;
      c.shot.style.width = `${f.w}px`;
      c.shot.style.height = `${f.h}px`;
    }
    dirty = true;
  };

  const a = blank();
  const b = blank();

  const draw = (now: number) => {
    raf = requestAnimationFrame(draw);
    const y = scrollY;
    if (!chapters.length) return;

    // The chapter whose top edge has most recently entered the screen.
    let k = 0;
    while (k < chapters.length - 1 && chapters[k + 1].top - y < vh) k++;
    const cur = chapters[k];
    const prev = chapters[Math.max(0, k - 1)];

    const running = !still.matches && cur.formation !== "strip";
    if (!dirty && !running && !settling && y === lastY) return;
    dirty = false;
    lastY = y;

    const edge = k === 0 ? 0 : cur.top - y;
    let t = k === 0 ? 1 : clamp(1 - edge / vh);
    if (still.matches) t = t > 0.5 ? 1 : 0;
    // The full list needs a clear screen: squares leave before its text
    // arrives, and come back only once it has nearly gone.
    if (cur.formation === "strip") t = clamp(t / 0.45);
    else if (prev.formation === "strip" && k > 0) t = clamp((t - 0.6) / 0.4);
    // Between two pictures the frame shuts like a lid and opens on the next.
    const lid = k > 0 && t < 1 && cur.formation === "frame" && prev.formation === "frame";
    const open = lid ? Math.abs(Math.cos(ease(t) * Math.PI)) : 1;
    const middle = probe.y + probe.h / 2;

    const progress = (c: Chapter) => clamp((y - c.top) / Math.max(1, c.height - vh));
    const time = still.matches ? 0 : now / 1000;
    const base = { stage: probe, time, bits, bytes, pointer, viewport, navBottom };
    const sa: Scene = { ...base, p: progress(prev) };
    const sb: Scene = { ...base, p: progress(cur) };

    if (t > 0.5 ? current !== k : current !== Math.max(0, k - 1)) {
      current = t > 0.5 ? k : Math.max(0, k - 1);
      onChapter(current);
    }
    cur.el.style.setProperty("--p", sb.p.toFixed(4));
    prev.el.style.setProperty("--p", sa.p.toFixed(4));

    // The header takes the colours of whatever is passing behind it.
    const under = edge < navBottom / 2 ? cur : prev;
    if (nav.style.getPropertyValue("--ground") !== under.ground) {
      nav.style.setProperty("--ground", under.ground);
      nav.style.setProperty("--ink", under.ink);
    }

    // The plane the squares sit on leans toward the pointer. Without one it
    // turns a little as the chapter scrolls.
    const lean = still.matches
      ? 0
      : (FLAT.has(cur.formation) ? 0 : t) + (FLAT.has(prev.formation) ? 0 : 1 - t);
    const aimX = pointer.on && !stacked ? pointer.x / viewport.w - 0.5 : (sb.p - 0.5) * 0.7;
    const aimY = pointer.on && !stacked ? pointer.y / viewport.h - 0.5 : -0.15;
    yaw += (aimX * 0.75 + Math.sin(time * 0.5) * 0.05 - yaw) * 0.06;
    pitch += (-aimY * 0.5 + Math.cos(time * 0.4) * 0.04 - pitch) * 0.06;
    const ya = yaw * lean;
    const pi = pitch * lean;
    const cy = Math.cos(ya);
    const sy = Math.sin(ya);
    const cp = Math.cos(pi);
    const sp = Math.sin(pi);
    const cx0 = probe.x + probe.w / 2;
    const cy0 = probe.y + probe.h / 2;
    const far = Math.max(620, probe.w * 1.7);
    /** Projects a point on the plane, `lift` pixels above it. */
    const project = (x: number, y: number, lift: number) => {
      const dx = x - cx0;
      const dy = y - cy0;
      const z = dx * sy + dy * sp + lift;
      const s = far / Math.max(far * 0.35, far - z);
      return [cx0 + (dx * cy + lift * -sy) * s, cy0 + (dy * cp + lift * -sp) * s, s] as const;
    };

    g.clearRect(0, 0, viewport.w, viewport.h);
    g.save();

    // On phones the stage is a solid panel that the text slides underneath.
    if (stacked) {
      const full = probe.y + probe.h + 12;
      const depth = (c: Chapter) => (c.formation === "strip" ? navBottom + 8 : full);
      const h = Math.ceil(depth(prev) + (depth(cur) - depth(prev)) * ease(t));
      g.fillStyle = prev.ground;
      g.fillRect(0, 0, viewport.w, h);
      if (edge < h) {
        g.fillStyle = cur.ground;
        g.fillRect(0, Math.max(0, edge), viewport.w, h - Math.max(0, edge));
      }
      // Nothing may stray onto the words below.
      g.beginPath();
      g.rect(0, 0, viewport.w, h);
      g.clip();
    } else if (cur.formation !== "strip" && prev.formation !== "strip") {
      // Side by side, the words keep their column to themselves.
      const left = probe.x - viewport.w * 0.035;
      g.beginPath();
      g.rect(left, 0, viewport.w - left, viewport.h);
      g.clip();
    }

    settling = false;
    const paint = (c: Cell, i: number) => {
      const on = c.y > edge ? cur : prev;
      g.globalAlpha = c.tone === 2 ? 0.16 : 1;
      g.fillStyle = c.tone === 1 ? on.mid : on.ink;
      // New bits pop: `level` chases the bit and briefly swells the square.
      const d = bits[i] - level[i];
      let swell = 1;
      if (Math.abs(d) > 0.01) {
        if (still.matches) level[i] = bits[i];
        else {
          level[i] += d * 0.16;
          settling = true;
          swell = 1 + Math.abs(d) * 0.45;
        }
      }
      const w = c.w * swell;
      const h = c.h * swell;
      if (c.r) {
        g.save();
        g.translate(c.x, c.y);
        g.rotate(c.r);
        g.fillRect(-w / 2, -h / 2, w, h);
        g.restore();
      } else g.fillRect(c.x - w / 2, c.y - h / 2, w, h);
    };

    drawExtras(cur, sb, t, edge, project);
    if (t < 1) drawExtras(prev, sa, 1 - t * 2.5, edge, project, true);

    const from = formations[prev.formation];
    const to = formations[cur.formation];
    for (let i = 0; i < COUNT; i++) {
      let lift = 0;
      to(i, sb, b);
      if (t < 1) {
        from(i, sa, a);
        // Routed, not tweened: each square runs one axis, then the other.
        const own = clamp((t - noise(i, 5) * 0.35) / 0.65);
        const first = ease(clamp(own * 2));
        const second = ease(clamp(own * 2 - 1));
        const [ex, ey] = noise(i, 6) > 0.5 ? [first, second] : [second, first];
        b.x = a.x + (b.x - a.x) * ex;
        b.y = a.y + (b.y - a.y) * ey;
        const e = ease(own);
        // Mid-route they rise off the plane, some much higher than others.
        if (lean > 0) lift = Math.sin(own * Math.PI) * noise(i, 8) ** 2 * far * 0.32;
        b.w = a.w + (b.w - a.w) * e;
        b.h = a.h + (b.h - a.h) * e;
        b.r = a.r + (b.r - a.r) * e;
        if (own < 0.5) b.tone = a.tone;
      }
      if (lid) b.y = middle + (b.y - middle) * open;
      if (lean > 0) {
        const [px, py, s] = project(b.x, b.y, lift);
        b.x = px;
        b.y = py;
        b.w *= s * cy;
        b.h *= s * cp;
      }
      paint(b, i);
    }
    g.restore();
    g.globalAlpha = 1;

    chapters.forEach((c, i) => {
      if (!c.shot) return;
      if (lid && (i === k || i === k - 1)) {
        const showing = i === (t > 0.5 ? k : k - 1);
        c.shot.style.clipPath = `inset(${(1 - open) * 50}% 0 round 10px)`;
        c.shot.style.visibility = showing ? "visible" : "hidden";
        return;
      }
      const inn = i === k ? clamp((t - 0.62) / 0.36) : i === k - 1 ? clamp(1 - t / 0.3) : 0;
      // Opens in hard steps, a row at a time, like an image arriving.
      const cut = 100 - Math.ceil(inn * 14) * (100 / 14);
      c.shot.style.clipPath = `inset(0 0 ${Math.max(0, cut)}% 0 round 10px)`;
      c.shot.style.visibility = inn > 0 ? "visible" : "hidden";
    });
  };

  /** The few lines that aren't squares: links between validators, scan beam. */
  function drawExtras(
    c: Chapter,
    s: Scene,
    show: number,
    edge: number,
    project: (x: number, y: number, lift: number) => readonly [number, number, number],
    isPrev = false,
  ) {
    if (show <= 0.6 || (c.formation !== "validators" && c.formation !== "scan")) return;
    const { x, y, w, h } = s.stage;
    g.save();
    g.beginPath();
    if (isPrev) g.rect(0, 0, viewport.w, Math.max(0, edge));
    else g.rect(0, Math.max(0, edge), viewport.w, viewport.h);
    g.clip();
    if (c.formation === "validators") {
      const fade = clamp(1 - (s.p - 0.5) / 0.12);
      g.lineWidth = 1;
      g.strokeStyle = c.ink;
      for (let n = 0; n < 4; n++)
        for (let m = n + 1; m < 4; m++) {
          const both = s.p > votedAt(n) && s.p > votedAt(m);
          g.globalAlpha = fade * (both ? 1 : 0.2);
          g.setLineDash(both ? [] : [2, 6]);
          const [x1, y1] = project(x + w * NODES[n][0], y + h * NODES[n][1], 0);
          const [x2, y2] = project(x + w * NODES[m][0], y + h * NODES[m][1], 0);
          g.beginPath();
          g.moveTo(x1, y1);
          g.lineTo(x2, y2);
          g.stroke();
        }
    } else {
      const at = scanY(s);
      if (at > 0 && at < 1) {
        const side = Math.min(w, h) * 0.86;
        const ly = y + h / 2 - side / 2 + at * side;
        const [x1, y1] = project(x + w / 2 - side * 0.6, ly, 0);
        const [x2, y2] = project(x + w / 2 + side * 0.6, ly, 0);
        g.strokeStyle = c.ink;
        g.lineWidth = 1.5;
        g.beginPath();
        g.moveTo(x1, y1);
        g.lineTo(x2, y2);
        g.stroke();
      }
    }
    g.restore();
  }

  const move = (e: PointerEvent) => {
    pointer.x = e.clientX;
    pointer.y = e.clientY;
    pointer.on = true;
    dirty = true;
  };
  const leave = () => {
    pointer.on = false;
    dirty = true;
  };
  const touch = (e: TouchEvent) => {
    pointer.x = e.touches[0].clientX;
    pointer.y = e.touches[0].clientY;
    pointer.on = true;
    dirty = true;
  };

  const ro = new ResizeObserver(measure);
  ro.observe(root);
  addEventListener("resize", measure);
  addEventListener("pointermove", move, { passive: true });
  addEventListener("touchstart", touch, { passive: true });
  addEventListener("touchmove", touch, { passive: true });
  document.documentElement.addEventListener("pointerleave", leave);
  measure();
  raf = requestAnimationFrame(draw);

  return {
    setMessage(nextBytes, nextBits) {
      bytes = new Uint8Array(nextBytes);
      bits = nextBits;
      settling = true;
      dirty = true;
    },
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
      removeEventListener("resize", measure);
      removeEventListener("pointermove", move);
      removeEventListener("touchstart", touch);
      removeEventListener("touchmove", touch);
      document.documentElement.removeEventListener("pointerleave", leave);
    },
  };
}
