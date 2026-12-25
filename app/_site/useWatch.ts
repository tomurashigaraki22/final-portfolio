import { useCallback, useEffect, useRef, useState } from "react";

const URL = "https://rpc.intertrain.online/healthz";
export const SLOTS = 32;
export const count = (n: number) => n.toLocaleString("en-US");

/** A check: how long the chain took to answer, or null when it did not. */
export type Check = { id: number; ms: number | null; height: number | null };

/** Asks the chain once, and once more if the first request is dropped on the way. */
async function ask(again = true): Promise<{ ms: number; height: number } | null> {
  const start = performance.now();
  try {
    const res = await fetch(URL, { cache: "no-store", signal: AbortSignal.timeout(8000) });
    const { height } = await res.json();
    return { ms: Math.round(performance.now() - start), height };
  } catch {
    return again ? ask(false) : null;
  }
}

/**
 * Times the real Intertrain RPC from the visitor's own browser: quickly at
 * first so there is something to see, then every three seconds while visible.
 */
export function useWatch(paused: boolean) {
  const [checks, setChecks] = useState<Check[]>([]);
  const id = useRef(0);
  const stop = useRef(paused);
  useEffect(() => {
    stop.current = paused;
  }, [paused]);

  const add = useCallback((ms: number | null, height: number | null) => {
    setChecks((c) => [...c.slice(1 - SLOTS), { id: id.current++, ms, height }]);
  }, []);

  /** One real check, asked for by hand. True when the chain answered. */
  const probe = useCallback(async () => {
    const got = await ask();
    add(got?.ms ?? null, got?.height ?? null);
    return got !== null;
  }, [add]);

  useEffect(() => {
    let live = true;
    let timer: ReturnType<typeof setTimeout>;
    let warm = false;
    let seen = 0;
    const check = async () => {
      if (!document.hidden && !stop.current) {
        const got = await ask();
        if (live && !stop.current) {
          // The first answer includes opening the connection, so it is not counted.
          if (warm || !got) add(got?.ms ?? null, got?.height ?? null);
          warm = true;
        }
        seen++;
      }
      if (live) timer = setTimeout(check, seen < 11 ? 260 : 3000);
    };
    check();
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [add]);

  return { checks, add, probe };
}
