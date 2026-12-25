"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Laptop, Phone } from "./Devices";
import Mark, { Owl } from "./Mark";
import { calm } from "./motion";
import { count, SLOTS, useWatch, type Check } from "./useWatch";

const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** watching, down, alerted, recovered */
type Phase = 0 | 1 | 2 | 3;
const beats = [
  { name: "Detect", note: "No answer. That’s one failed check." },
  { name: "Alert", note: "My phone knows before anyone tweets." },
  { name: "Recover", note: "Back up. Now I read the logs." },
];

function useClock() {
  const [now, setNow] = useState("");
  useEffect(() => {
    const f = new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" });
    const tick = () => setNow(f.format(new Date()));
    tick();
    const t = setInterval(tick, 5000);
    return () => clearInterval(t);
  }, []);
  return now;
}
const clockNote = (now: string) => {
  const h = parseInt(now);
  if (Number.isNaN(h)) return "my time";
  return h < 5 ? "my time. Yes, still up." : h < 12 ? "my time. Coffee first." : h < 17 ? "my time. Deep in it." : "my time. Best hours to ship.";
};

export default function Hero({ name, email }: { name: string; email: string }) {
  // Without scripts, and for calm motion, the story is already finished.
  const [phase, setPhase] = useState<Phase>(3);
  const [busy, setBusy] = useState(false);
  const run = useRef(0);
  const { checks, add, probe } = useWatch(busy);
  const now = useClock();
  const good = useRef(0);
  useEffect(() => {
    good.current = checks.filter((c) => c.ms !== null).length;
  }, [checks]);

  const drill = useCallback(async () => {
    const mine = ++run.current;
    const on = () => run.current === mine;
    const quick = calm();
    setBusy(true);
    setPhase(1);
    for (let i = 0; i < 5; i++) {
      if (!on()) return;
      add(null, null);
      if (i === 2) setPhase(2);
      await wait(quick ? 200 : 620);
    }
    if (!on()) return;
    // "Back" is only said once the real chain has really answered.
    const back = await probe();
    if (!on()) return;
    if (back) setPhase(3);
    setBusy(false);
  }, [add, probe]);

  useEffect(() => {
    if (calm()) return;
    const runs = run;
    const mine = ++runs.current;
    const start = setTimeout(async () => {
      setPhase(0);
      await wait(4200);
      // On a slow line, let some real readings arrive first.
      for (let i = 0; i < 24 && good.current < 4; i++) await wait(300);
      if (runs.current === mine) drill();
    }, 0);
    return () => {
      clearTimeout(start);
      runs.current++;
    };
  }, [drill]);

  const last = checks.at(-1);
  const down = last?.ms === null;
  const beat = phase ? beats[phase - 1] : null;

  return (
    <header id="top" className="hero" data-phase={phase}>
      <div className="bar">
        <a href="#top" className="brand"><Mark /> {name}</a>
        <p className="bar-time">Port Harcourt <b>{now}</b><span className="note">{clockNote(now)}</span></p>
      </div>

      <h1 aria-label="I built the chain. And what watches it.">
        <span className="line">I built the chain.</span>
        <span className="line line-two">
          And what watches it.
          <span aria-hidden="true">And what watches it.</span>
        </span>
      </h1>

      <div className="pitch">
        <p className="lead">Blockchain and backend engineer.</p>
        <p>I built Intertrain, WorldStreet’s blockchain, from start to finish. WatchUp is my own product. Here, one is watching the other.</p>
        <div className="actions">
          <a className="button" href="#contact">Start a project</a>
          <a className="button button-line" href={`mailto:${email}`}>Email me</a>
        </div>
      </div>

      <div className="devices">
        <Laptop><Panel checks={checks} drill={busy} /></Laptop>
        <Phone className="lock" time={now || "9:41"}>
          <p className="lock-time">{now || "9:41"}</p>
          <Alerts phase={phase} />
        </Phone>
      </div>

      <div className="live">
        <p className="live-label">Intertrain, answering in</p>
        <p className={`live-number${down ? " bad" : ""}`}>
          {!last ? "…" : down ? "No answer" : <>{count(last.ms!)}<small>ms</small></>}
        </p>
        <p className="note">{busy ? "a drill. The real chain is fine." : down ? "can’t reach it from your network" : "timed live, from your browser"}</p>
        <ol className="beats">
          {beats.map((b, i) => <li key={b.name} className={phase > i ? "done" : ""}>{b.name}</li>)}
        </ol>
        <button type="button" className="break" onClick={drill} disabled={busy}>{busy ? "Breaking…" : "Break it"}</button>
        <p className="note live-beat" aria-live="polite">{beat ? beat.note : "go on, press it"}</p>
      </div>
    </header>
  );
}

function Alerts({ phase }: { phase: Phase }) {
  return (
    <div className="alerts">
      <div className={`alert${phase >= 3 ? " on" : ""}`}>
        <span className="alert-icon"><Owl /></span>
        <p><b>intertrain-rpc is back</b>Answering again.</p>
      </div>
      <div className={`alert alert-bad${phase >= 2 ? " on" : ""}`}>
        <span className="alert-icon"><Owl /></span>
        <p><b>intertrain-rpc is down</b>3 checks failed in a row.</p>
      </div>
    </div>
  );
}

const W = 600;
const H = 200;

/** WatchUp's own monitor panel, pointed at Intertrain. */
function Panel({ checks, drill }: { checks: Check[]; drill: boolean }) {
  const last = checks.at(-1);
  const down = last?.ms === null;
  const good = checks.filter((c) => c.ms !== null);
  const top = Math.max(500, ...good.map((c) => c.ms! * 1.35));
  const n = checks.length;
  const pts = checks.map((c, i) => [n > 1 ? (i / (n - 1)) * W : W, c.ms === null ? 16 : H - (c.ms / top) * (H - 30) - 8]);
  const line = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join("");
  const sorted = good.map((c) => c.ms!).sort((a, b) => a - b);
  const median = sorted.length ? sorted[sorted.length >> 1] : null;
  const height = good.at(-1)?.height;
  return (
    <div className={`panel${down ? " panel-down" : ""}`}>
      <div className="panel-top">
        <span className="panel-name"><Owl /> intertrain-rpc <em>mainnet</em></span>
        <span className="panel-state">{!last ? "Connecting…" : drill ? "Down (drill)" : down ? "Unreachable" : "Healthy"}</span>
      </div>
      <dl className="panel-stats">
        <div><dt>Response</dt><dd className={down ? "bad" : "good"}>{!last ? "…" : down ? "Timeout" : `${count(last.ms!)} ms`}</dd></div>
        <div><dt>Median</dt><dd>{median === null ? "…" : `${count(median)} ms`}</dd></div>
        <div><dt>Latest block</dt><dd>{height ? count(height) : "…"}</dd></div>
        <div><dt>Checks passed</dt><dd>{n ? `${good.length} of ${n}` : "…"}</dd></div>
      </dl>
      <svg className="panel-chart" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="stroke" gradientUnits="userSpaceOnUse" x1="0" x2={W} y1="0" y2="0">
            {checks.map((c, i) => <stop key={c.id} offset={n > 1 ? i / (n - 1) : 0} stopColor={c.ms === null ? "#d9402b" : "#11a259"} />)}
          </linearGradient>
          <linearGradient id="wash" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={down ? "#d9402b" : "#11a259"} stopOpacity=".16" /><stop offset="1" stopColor={down ? "#d9402b" : "#11a259"} stopOpacity="0" />
          </linearGradient>
        </defs>
        {[50, 100, 150].map((y) => <path key={y} d={`M0 ${y}H${W}`} className="grid" />)}
        {n > 1 && <><path d={`${line}L${W} ${H}L0 ${H}Z`} fill="url(#wash)" /><path d={line} fill="none" stroke="url(#stroke)" className="trace" /></>}
      </svg>
      <div className="ticks" aria-hidden="true">
        {Array.from({ length: SLOTS }, (_, i) => {
          const c = checks[i - (SLOTS - n)];
          return <i key={i} className={!c ? "" : c.ms === null ? "bad" : "good"} />;
        })}
      </div>
    </div>
  );
}
