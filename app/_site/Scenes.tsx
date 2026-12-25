"use client";

import Image, { type StaticImageData } from "next/image";
import { useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Laptop, Phone } from "./Devices";
import Mark, { Owl } from "./Mark";
import { useProgress, useSeen } from "./motion";

/** WatchUp's owl opens its eyes, then the page is there. */
export function Opening() {
  return <div className="opening" aria-hidden="true"><Owl /></div>;
}

/** Lights up word by word as it is read. */
export function Reading({ text, note }: { text: string; note: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [lit, setLit] = useState(0);
  const words = text.split(" ");
  useProgress(ref, (p) => setLit(Math.round(Math.min(1, p * 1.25) * words.length)));
  return (
    <section className="reading" ref={ref} id="about" aria-label="About">
      <div>
        <p className="reading-text">
          {words.map((w, i) => <span key={i} className={i < lit ? "lit" : ""}>{w} </span>)}
        </p>
        <p className={`note${lit >= words.length ? "" : " note-off"}`}>{note}</p>
      </div>
    </section>
  );
}

export type Show = {
  name: string;
  role: string;
  line: string;
  notes: string[];
  tint: string;
  image?: StaticImageData;
  phones?: StaticImageData[];
  href?: string;
  host?: string;
};

/** One product at a time, on the device it was made for. */
export function Stage({ shows }: { shows: Show[] }) {
  const ref = useRef<HTMLElement>(null);
  const [at, setAt] = useState(0);
  const n = shows.length;
  useProgress(ref, (p) => setAt(Math.min(n - 1, Math.floor(p * n))));
  const go = (i: number) => {
    const el = ref.current!;
    scrollTo({ top: el.offsetTop + ((el.offsetHeight - innerHeight) * (i + 0.5)) / n, behavior: "smooth" });
  };
  const state = (i: number) => (i === at ? "now" : i < at ? "past" : "next");
  return (
    <section ref={ref} id="work" className="show" style={{ "--count": n } as CSSProperties} aria-label="Selected work">
      <div className="show-pin">
        {shows.map((s, i) => <span key={s.name} aria-hidden="true" className={`tint ${state(i)}`} style={{ "--tint": s.tint } as CSSProperties} />)}
        <div className="names" aria-hidden="true">
          {shows.map((s, i) => (
            <p key={s.name} className={state(i)}>
              {Array.from(s.name).map((c, k) => <span key={k} style={{ "--k": k } as CSSProperties}>{c === " " ? "\u00a0" : c}</span>)}
            </p>
          ))}
        </div>
        <div className="kit">
          {shows.map((s, i) => (
            <div key={s.name} className={`kit-item ${state(i)}`}>
              {s.image && <Laptop><Image src={s.image} alt={`${s.name} on a laptop`} placeholder="blur" loading="eager" fetchPriority="low" sizes="(min-width: 900px) 52vw, 94vw" /></Laptop>}
              {s.phones && (
                <div className="pair">
                  {s.phones.map((p, k) => <Phone key={k}><Image src={p} alt={k ? "" : `${s.name} on a phone`} placeholder="blur" loading="eager" fetchPriority="low" sizes="(min-width: 900px) 18vw, 40vw" /></Phone>)}
                </div>
              )}
            </div>
          ))}
        </div>
        <div className="abouts">
          {shows.map((s, i) => (
            <article key={s.name} className={state(i)} inert={i !== at}>
              <p className="role">{s.role}</p>
              <h3><span className="sr-only">{s.name}. </span>{s.line}</h3>
              <ul>{s.notes.map((t) => <li key={t}>{t}</li>)}</ul>
              {s.href && <a className="button button-line" href={s.href} target="_blank" rel="noreferrer">Visit {s.host}</a>}
            </article>
          ))}
        </div>
        <ol className="index">
          {shows.map((s, i) => (
            <li key={s.name}><button type="button" className={state(i)} aria-current={i === at || undefined} onClick={() => go(i)}><span>{s.name}</span></button></li>
          ))}
        </ol>
      </div>
    </section>
  );
}

export type Part = { title: string; text: string; note: string; image: StaticImageData; alt: string };

/** What I build, shown running on phones. */
export function Parts({ parts }: { parts: Part[] }) {
  const ref = useRef<HTMLUListElement>(null);
  const seen = useSeen(ref);
  return (
    <ul ref={ref} className={`parts${seen ? " up" : ""}`}>
      {parts.map((p, i) => (
        <li key={p.title} style={{ "--n": i } as CSSProperties}>
          <h3>{p.title}</h3>
          <p>{p.text}</p>
          <p className="note">{p.note}</p>
          <div className="part-phone"><Phone><Image src={p.image} alt={p.alt} placeholder="blur" sizes="(min-width: 900px) 20vw, 66vw" /></Phone></div>
        </li>
      ))}
    </ul>
  );
}

export type More = { name: string; kind: string; blurb: string; status: string; image: StaticImageData; href?: string; host?: string };

/** Names that open one at a time. */
export function MoreWork({ items }: { items: More[] }) {
  const [open, setOpen] = useState(0);
  return (
    <ul className="more-list">
      {items.map((p, i) => (
        <li key={p.name} className={i === open ? "open" : ""}>
          <h3>
            <button type="button" aria-expanded={i === open} aria-controls={`more-${i}`} onClick={() => setOpen(i === open ? -1 : i)}>
              <span>{p.name}</span> <small>{p.kind}</small>
            </button>
          </h3>
          <div id={`more-${i}`} className="more-body" inert={i !== open}>
            <div>
              <div className="more-inner">
                <div className="more-shot"><Image src={p.image} alt={`${p.name} on screen`} placeholder="blur" sizes="(min-width: 900px) 55vw, 94vw" /></div>
                <div className="more-text">
                  <p>{p.blurb}</p>
                  {p.href ? <a className="button button-line" href={p.href} target="_blank" rel="noreferrer">Visit {p.host}</a> : <p className="note">{p.status.toLowerCase()}</p>}
                </div>
              </div>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** WatchUp's green opens from a single status dot until it is the page. */
export function Closing({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  const seen = useSeen(ref, "0px 0px -45% 0px");
  return (
    <footer ref={ref} id="contact" className={`closing${seen ? " open" : ""}`}>
      <div className="closing-in">{children}</div>
    </footer>
  );
}

export function Dock() {
  const ring = useRef<SVGCircleElement>(null);
  const page = useRef<HTMLElement | null>(null);
  const attach = (el: HTMLElement | null) => {
    page.current = el ? document.body : null;
  };
  useProgress(page, (p) => ring.current?.style.setProperty("stroke-dashoffset", String(1 - p)));
  return (
    <nav ref={attach} className="dock" aria-label="Page">
      <a href="#top" className="dock-mark" aria-label="Back to top">
        <svg viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="20.500" /><circle ref={ring} cx="22" cy="22" r="20.500" pathLength={1} /></svg>
        <Mark />
      </a>
      <a href="#work">Work</a>
      <a href="#build">Skills</a>
      <a href="#ledger">More</a>
      <a href="#contact" className="dock-hire">Hire me</a>
    </nav>
  );
}
