"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import type { City, Look } from "./engine";
import { SHOTS, shot } from "./story";

type Film = { fixed: boolean; down: number | null; fix: () => void };
const Ctx = createContext<Film>({ fixed: false, down: null, fix: () => {} });

const clock = (t: number) => {
  // 02:14 when you arrive, 06:52 at the end.
  const m = 134 + Math.round((t / (SHOTS.length - 1)) * 278);
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
};

/** The city behind the page. The page scrolls natively; only the camera follows. */
export default function FilmStage({ look, children }: { look: Omit<Look, "small" | "font">; children: ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const film = useRef<HTMLDivElement>(null);
  const time = useRef<HTMLSpanElement>(null);
  const city = useRef<City | null>(null);
  const wentDark = useRef(0);
  const [state, setState] = useState<"loading" | "ready" | "flat">("loading");
  const [fixed, setFixed] = useState(false);
  const [down, setDown] = useState<number | null>(null);

  const fix = useCallback(() => {
    if (city.current) city.current.fixed = true;
    setFixed((was) => {
      if (!was && wentDark.current) setDown(Math.max(1, Math.round((performance.now() - wentDark.current) / 1000)));
      return true;
    });
  }, []);

  useEffect(() => {
    let dead = false;
    let engine: City | null = null;
    let flat = false;
    // Devices that cannot draw the city get a photograph of each scene.
    const goFlat = () => {
      flat = true;
      setState("flat");
      read();
    };
    const root = document.documentElement;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const shots = [...document.querySelectorAll<HTMLElement>("[data-shot]")];
    const words = shots.map((s) => s.querySelector<HTMLElement>("[data-words]")!);

    let tops: number[] = [];
    const measure = () => {
      tops = shots.map((s) => s.offsetTop);
      const end = shots.at(-1)!;
      tops.push(end.offsetTop + end.offsetHeight);
    };
    let ticking = false;
    const read = () => {
      ticking = false;
      const y = scrollY;
      let i = 0;
      while (i < shots.length - 1 && y >= tops[i + 1]) i++;
      const f = Math.min(1, Math.max(0, (y - tops[i]) / (tops[i + 1] - tops[i])));
      const last = i === shots.length - 1;
      const t = i + (last ? 0 : f);
      // Reduced motion cuts from scene to scene instead of flying.
      engine?.scroll(calm.matches ? Math.min(shots.length - 1, Math.round(t) + 0.32) : t);
      words.forEach((w, k) => {
        const d = t - k;
        // In before the camera settles, out before it leaves.
        const v = k === shots.length - 1 ? Math.min(1, Math.max(0, (d + 0.24) / 0.2)) : Math.min(1, Math.max(0, k === 0 ? 1 : (d + 0.24) / 0.2), Math.max(0, (0.62 - d) / 0.16));
        w.style.opacity = String(v);
        w.style.visibility = v > 0.02 ? "visible" : "hidden";
      });
      if (flat && film.current) film.current.style.backgroundImage = `url(/city/${SHOTS[Math.min(shots.length - 1, Math.round(t))].id}.webp)`;
      root.dataset.sky = t > shot("morning") - 0.4 ? "day" : "night";
      root.dataset.low = String(shots[Math.min(shots.length - 1, Math.round(t))].classList.contains("low"));
      root.dataset.past = String(y > tops.at(-1)! - innerHeight * 0.5);
      if (time.current) time.current.textContent = clock(t);
      if (t > shot("dark") + 0.06 && !wentDark.current) wentDark.current = performance.now();
      if (t < shot("dark") - 0.6 && wentDark.current) {
        // Scrolled all the way back: let it happen again.
        wentDark.current = 0;
        if (engine) engine.fixed = false;
        setFixed(false);
        setDown(null);
      }
      if (t > shot("fix") + 0.72) fix();
    };
    const onScroll = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(read);
      }
    };
    let width = innerWidth;
    const onResize = () => {
      // A phone's address bar sliding away is not a resize.
      if (innerWidth === width && matchMedia("(pointer: coarse)").matches) return;
      width = innerWidth;
      measure();
      engine?.resize();
      read();
    };
    const onPoint = (e: PointerEvent) => {
      if (e.pointerType === "mouse") engine?.point((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1);
    };
    const onHide = () => {
      if (!engine || calm.matches) return;
      if (document.hidden) engine.stop();
      else engine.start();
    };
    measure();
    read();
    const ro = new ResizeObserver(measure);
    ro.observe(document.body);
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onResize);
    addEventListener("pointermove", onPoint, { passive: true });
    document.addEventListener("visibilitychange", onHide);

    const boot = async () => {
      try {
        if (!document.createElement("canvas").getContext("webgl2")) throw new Error("no webgl2");
        const font = getComputedStyle(document.body).fontFamily;
        const [{ City }] = await Promise.all([import("./engine"), document.fonts.load(`600 40px ${font}`).catch(() => null)]);
        if (dead || !canvas.current) return;
        const small = matchMedia("(pointer: coarse), (max-width: 760px)").matches;
        engine = new City(canvas.current, { ...look, small, font });
        engine.still = calm.matches;
        engine.fixed = false;
        city.current = engine;
        engine.onReady = () => setState("ready");
        if (process.env.NODE_ENV !== "production") (window as unknown as { city: City }).city = engine;
        canvas.current.addEventListener("webglcontextlost", goFlat);
        read();
        if (calm.matches) engine.frame(0);
        else engine.start();
      } catch {
        if (!dead) goFlat();
      }
    };
    boot();
    return () => {
      dead = true;
      engine?.dispose();
      city.current = null;
      ro.disconnect();
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onResize);
      removeEventListener("pointermove", onPoint);
      document.removeEventListener("visibilitychange", onHide);
    };
  }, [look, fix]);

  useEffect(() => {
    // Reduced motion only draws when asked.
    if (city.current?.still) city.current.frame(0);
  }, [fixed]);

  return (
    <Ctx value={{ fixed, down, fix }}>
      <div ref={film} className="film" data-state={state} aria-hidden="true">
        <canvas ref={canvas} />
      </div>
      <a className="skip" href="#directory">Skip the story and see every project</a>
      <header className="bar">
        <a href="#top">Tomiwa Raphael</a>
        <span className="time" ref={time} aria-hidden="true">02:14</span>
        <a className="hire" href="#plot">Hire me</a>
      </header>
      {children}
    </Ctx>
  );
}

/** The one thing you can do in the story: bring your own light back. */
export function Fix() {
  const { fixed, down, fix } = useContext(Ctx);
  return (
    <div aria-live="polite">
      {fixed ? (
        <>
          <h2>{down ? `Back on after ${down} second${down === 1 ? "" : "s"}.` : "And it’s back on."}</h2>
          <p>Real outages don’t come with a button. WatchUp is the next best thing.</p>
        </>
      ) : (
        <>
          <h2>Now you know where to look.</h2>
          <p>So go and fix it.</p>
          <button type="button" className="button" onClick={fix}>Turn the light back on</button>
        </>
      )}
    </div>
  );
}

/** The chain's newest block, read from the chain itself. Says nothing if it cannot. */
export function Height() {
  const box = useRef<HTMLParagraphElement>(null);
  const [height, setHeight] = useState<number | null>(null);
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let live = false;
    const ask = async () => {
      try {
        const res = await fetch("https://rpc.intertrain.online/healthz", { cache: "no-store", signal: AbortSignal.timeout(8000) });
        const { height: h } = await res.json();
        if (live && typeof h === "number") setHeight(h);
      } catch {}
      if (live) timer = setTimeout(ask, 3000);
    };
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting === live) return;
      live = e.isIntersecting;
      clearTimeout(timer);
      if (live) ask();
    });
    io.observe(box.current!);
    return () => {
      live = false;
      clearTimeout(timer);
      io.disconnect();
    };
  }, []);
  return <p ref={box} className="live">{height !== null && <>Block {height.toLocaleString("en-US")} is its latest, right now.</>}</p>;
}
