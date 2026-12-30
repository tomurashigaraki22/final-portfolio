"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { Engine } from "./engine";

/**
 * Holds the page still while the scenes play. Each step of the scroll
 * is one scene; a scene plays on its own clock once you reach it, so a quick
 * flick never leaves anything half done.
 */
export default function Stage({ children }: { children: ReactNode }) {
  const track = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = track.current!, box = stage.current!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const panels = [...box.querySelectorAll<HTMLElement>("[data-panel]")];
    let wire: Engine;
    const root = document.documentElement;
    const lift = () => (root.dataset.go = "");
    try {
      wire = new Engine(canvas.current!, box);
    } catch {
      // No 3D here: the page falls back to plain sections.
      root.classList.remove("wire");
      lift();
      return;
    }
    if (process.env.NODE_ENV !== "production" || location.hash === "#check") (window as unknown as { wire: Engine }).wire = wire;
    let scene = -1, seen = true, ready = false;
    const read = () => {
      const r = el.getBoundingClientRect();
      const each = (r.height - box.offsetHeight) / (panels.length - 1);
      const p = Math.max(0, Math.min(panels.length - 1, -r.top / each));
      const next = Math.round(p);
      if (next !== scene) {
        if (scene === 0) root.dataset.moved = "";
        scene = next;
        panels.forEach((q, i) => {
          q.toggleAttribute("data-on", i === scene);
          q.inert = i !== scene;
        });
      }
      if (ready) wire.scroll(scene, p - scene + 0.5);
    };
    const measure = () => {
      wire.measure();
      read();
    };
    const begin = () => {
      ready = true;
      wire.still = calm.matches;
      measure();
      if (seen && !document.hidden) wire.start();
    };
    read();
    // The owl keeps blinking until everything is ready, and blinks twice at least.
    let timer: ReturnType<typeof setTimeout>;
    const seenAt = performance.getEntriesByName("first-contentful-paint")[0]?.startTime ?? performance.now();
    // Hand the shapes over a few at a time, so the blink never stutters.
    const warm = wire.warm();
    const feed = () => {
      const from = performance.now();
      while (performance.now() - from < 6) if (warm.next().done) return;
      idle = requestAnimationFrame(feed);
    };
    let idle = requestAnimationFrame(feed);
    document.fonts.ready.then(() => {
      timer = setTimeout(() => {
        lift();
        timer = setTimeout(begin, calm.matches ? 0 : 420);
      }, calm.matches ? 0 : Math.max(0, seenAt + 1200 - performance.now()));
    });

    const io = new IntersectionObserver(([e]) => {
      seen = e.isIntersecting;
      if (seen && ready && !document.hidden) wire.start();
      else wire.stop();
    });
    io.observe(el);
    const hide = () => (document.hidden || !seen || !ready ? wire.stop() : wire.start());
    const move = (e: PointerEvent) => {
      if (e.pointerType === "mouse") wire.point((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    };
    const still = () => {
      wire.still = calm.matches;
      if (calm.matches) wire.stop();
      else hide();
      measure();
    };
    const ro = new ResizeObserver(() => ready && measure());
    ro.observe(box);
    const lost = (e: Event) => {
      e.preventDefault();
      wire.stop();
      root.classList.remove("wire");
    };
    const cv = canvas.current!;
    cv.addEventListener("webglcontextlost", lost);
    addEventListener("scroll", read, { passive: true });
    addEventListener("pointermove", move, { passive: true });
    document.addEventListener("visibilitychange", hide);
    calm.addEventListener("change", still);
    return () => {
      clearTimeout(timer);
      cancelAnimationFrame(idle);
      io.disconnect();
      ro.disconnect();
      cv.removeEventListener("webglcontextlost", lost);
      removeEventListener("scroll", read);
      removeEventListener("pointermove", move);
      document.removeEventListener("visibilitychange", hide);
      calm.removeEventListener("change", still);
      wire.stop();
    };
  }, []);

  return (
    <div ref={track} className="track">
      <div ref={stage} className="stage">
        {children}
        <canvas ref={canvas} aria-hidden="true" />
      </div>
    </div>
  );
}
