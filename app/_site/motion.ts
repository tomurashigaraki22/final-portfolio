import { useEffect, useRef, useState, type RefObject } from "react";

export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * How far a section has been scrolled through, 0 to 1, called once a frame and
 * only while the section is on screen. Callers turn it into steps, and each
 * step then plays on its own clock, so a fast flick never leaves one half done.
 */
export function useProgress(ref: RefObject<HTMLElement | null>, onChange: (p: number) => void) {
  const call = useRef(onChange);
  useEffect(() => {
    call.current = onChange;
  });
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    const read = () => {
      frame = 0;
      const r = el.getBoundingClientRect();
      call.current(Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - innerHeight))));
    };
    const ask = () => {
      frame ||= requestAnimationFrame(read);
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) addEventListener("scroll", ask, { passive: true });
      else removeEventListener("scroll", ask);
      ask();
    });
    io.observe(el);
    addEventListener("resize", ask);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
      removeEventListener("scroll", ask);
      removeEventListener("resize", ask);
    };
  }, [ref]);
}

/** Turns true the first time an element is properly on screen. */
export function useSeen(ref: RefObject<Element | null>, rootMargin = "0px 0px -22% 0px") {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setSeen(true);
        io.disconnect();
      },
      { rootMargin },
    );
    io.observe(ref.current);
    return () => io.disconnect();
  }, [ref, rootMargin]);
  return seen;
}
