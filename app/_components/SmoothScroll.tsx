"use client";

import { useEffect } from "react";

/** How long a jump to an in-page anchor takes. Deliberately unhurried. */
const DURATION = 1100;

const easeInOutCubic = (t: number) =>
  t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/**
 * Slow, eased scrolling for in-page anchors. The browser's own
 * `scroll-behavior: smooth` is fixed-speed and finishes too fast for a page
 * this tall, so anchor clicks are animated by hand instead.
 */
export default function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let raf = 0;

    const scrollTo = (to: number) => {
      const from = window.scrollY;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const target = Math.max(0, Math.min(to, max));
      const delta = target - from;
      if (Math.abs(delta) < 2) return;

      const start = performance.now();
      cancelAnimationFrame(raf);

      const step = (now: number) => {
        const t = Math.min(1, (now - start) / DURATION);
        window.scrollTo(0, from + delta * easeInOutCubic(t));
        if (t < 1) raf = requestAnimationFrame(step);
      };
      raf = requestAnimationFrame(step);
    };

    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey) return;

      const anchor = (e.target as HTMLElement)?.closest?.("a");
      const href = anchor?.getAttribute("href");
      if (!href || !href.startsWith("#") || href === "#") return;

      const el = document.querySelector(href);
      if (!el) return;

      e.preventDefault();
      // Match the section's own scroll-margin so headings clear the nav.
      const offset =
        parseFloat(getComputedStyle(el).scrollMarginTop || "0") || 0;
      scrollTo(el.getBoundingClientRect().top + window.scrollY - offset);
      history.replaceState(null, "", href);
    };

    // Any wheel/touch/key input cancels an in-flight animation.
    const cancel = () => cancelAnimationFrame(raf);

    document.addEventListener("click", onClick);
    window.addEventListener("wheel", cancel, { passive: true });
    window.addEventListener("touchstart", cancel, { passive: true });
    window.addEventListener("keydown", cancel);

    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("click", onClick);
      window.removeEventListener("wheel", cancel);
      window.removeEventListener("touchstart", cancel);
      window.removeEventListener("keydown", cancel);
    };
  }, []);

  return null;
}
