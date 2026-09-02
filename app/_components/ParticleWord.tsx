"use client";

import { useEffect, useRef } from "react";

type Props = {
  /** Text to render as dust. */
  text?: string;
  /** Rotation in degrees — negative tilts up to the right. */
  angle?: number;
  /** Peak opacity when the word is centred in the viewport. */
  peak?: number;
  /** Distance in px between sampled glyph pixels. Lower = denser = heavier. */
  density?: number;
  className?: string;
};

type Particle = {
  /** Home position on the glyph. */
  hx: number;
  hy: number;
  /** Current position. */
  x: number;
  y: number;
  /** Drift phase + speed, so no two grains move alike. */
  px: number;
  py: number;
  sx: number;
  sy: number;
  /** Scatter radius while the word is settling. */
  r: number;
  size: number;
  alpha: number;
};

export default function ParticleWord({
  text = "TOMIWA",
  angle = -18,
  peak = 0.5,
  density = 5,
  className = "",
}: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  /** 0 = out of view, 1 = centred. Written by scroll, read by the raf loop. */
  const presence = useRef(0);

  useEffect(() => {
    const host = hostRef.current;
    const canvas = canvasRef.current;
    if (!host || !canvas) return;

    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    // Canvas cannot parse CSS custom properties, so resolve the family first.
    const family =
      getComputedStyle(host).fontFamily ||
      "system-ui, -apple-system, sans-serif";
    const font = (px: number) => `800 ${px}px ${family}`;

    let particles: Particle[] = [];
    let w = 0;
    let h = 0;
    let raf = 0;
    let t = 0;

    /** Sample the glyphs of `text` into particle homes. */
    const build = () => {
      const rect = host.getBoundingClientRect();
      w = Math.max(1, Math.round(rect.width));
      h = Math.max(1, Math.round(rect.height));

      canvas.width = w * dpr;
      canvas.height = h * dpr;
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Draw the word once, offscreen, then read its pixels.
      const off = document.createElement("canvas");
      off.width = w;
      off.height = h;
      const octx = off.getContext("2d", { willReadFrequently: true });
      if (!octx) return;

      const size = Math.round(h * 0.78);
      octx.font = font(size);
      octx.textAlign = "center";
      octx.textBaseline = "middle";
      octx.fillStyle = "#000";

      // Shrink to fit the host width before sampling.
      const measured = octx.measureText(text).width;
      const scale = measured > w * 0.96 ? (w * 0.96) / measured : 1;
      octx.font = font(Math.round(size * scale));
      octx.fillText(text, w / 2, h / 2);

      const data = octx.getImageData(0, 0, w, h).data;
      const next: Particle[] = [];

      for (let y = 0; y < h; y += density) {
        for (let x = 0; x < w; x += density) {
          if (data[(y * w + x) * 4 + 3] < 128) continue;
          // Jitter each grain off the pixel grid so it reads as dust, not a mesh.
          const hx = x + (Math.random() - 0.5) * density * 1.6;
          const hy = y + (Math.random() - 0.5) * density * 1.6;
          next.push({
            hx,
            hy,
            x: hx,
            y: hy,
            px: Math.random() * Math.PI * 2,
            py: Math.random() * Math.PI * 2,
            sx: 0.15 + Math.random() * 0.35,
            sy: 0.15 + Math.random() * 0.35,
            r: 14 + Math.random() * 46,
            size: Math.random() < 0.12 ? 1.7 : Math.random() < 0.5 ? 1.1 : 0.7,
            alpha: 0.35 + Math.random() * 0.65,
          });
        }
      }
      particles = next;
    };

    /** How centred the word is in the viewport, eased at both ends. */
    const measurePresence = () => {
      const rect = host.getBoundingClientRect();
      const vh = window.innerHeight;
      const centre = rect.top + rect.height / 2;
      // 0 at a full viewport away from centre, 1 dead centre.
      const d = Math.abs(centre - vh / 2) / (vh * 0.75);
      const p = Math.max(0, 1 - d);
      presence.current = p * p * (3 - 2 * p); // smoothstep
    };

    const paint = () => {
      ctx.clearRect(0, 0, w, h);

      const p = presence.current;
      if (p > 0.002) {
        // Grains gather as the word arrives and scatter as it leaves.
        const scatter = 1 - p;
        ctx.fillStyle = "#0a0a0a";
        for (let i = 0; i < particles.length; i++) {
          const g = particles[i];
          const dx = Math.cos(t * g.sx * 6 + g.px) * g.r * scatter;
          const dy = Math.sin(t * g.sy * 6 + g.py) * g.r * scatter;
          // A little life even at rest.
          const bx = Math.cos(t * 2 + g.px) * 0.8;
          const by = Math.sin(t * 2 + g.py) * 0.8;
          g.x = g.hx + dx + bx;
          g.y = g.hy + dy + by;

          ctx.globalAlpha = g.alpha * p * peak;
          ctx.fillRect(g.x, g.y, g.size, g.size);
        }
        ctx.globalAlpha = 1;
      }
    };

    const loop = () => {
      t += 0.006;
      paint();
      raf = requestAnimationFrame(loop);
    };

    build();
    measurePresence();

    // Paint immediately so the word is there before the first frame lands
    // (rAF is throttled in background tabs).
    paint();

    if (!reduced) raf = requestAnimationFrame(loop);

    document.fonts?.ready.then(() => {
      build();
      measurePresence();
      paint();
    });

    const onScroll = () => {
      measurePresence();
      if (reduced) paint();
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    const ro = new ResizeObserver(() => {
      build();
      measurePresence();
      paint();
    });
    ro.observe(host);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      ro.disconnect();
    };
  }, [text, peak, density]);

  return (
    <div
      ref={hostRef}
      aria-hidden
      className={`pointer-events-none select-none ${className}`}
      style={{ transform: `rotate(${angle}deg)` }}
    >
      <canvas ref={canvasRef} className="h-full w-full" />
    </div>
  );
}
