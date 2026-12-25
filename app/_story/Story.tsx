"use client";

import Image from "next/image";
import {
  useDeferredValue,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";
import { profile, featured, otherProjects, skillGroups, type Project } from "../_data/content";
import { startEngine, type Engine } from "./engine";
import type { FormationName } from "./formations";
import { sha256, toBits, toHex } from "./sha256";

const DEFAULT_MESSAGE = "hello tomiwa";

const project = (name: string): Project => {
  const p = featured.find((x) => x.name === name);
  if (!p) throw new Error(`No featured project called ${name}`);
  return p;
};

/** White throughout. Black is kept for when the lights go out. */
type Tone = "white" | "black";

/** One screenful of story. `state` is what the header says about the message. */
function Chapter({
  id,
  formation,
  tone = "white",
  long,
  children,
}: {
  id: string;
  formation: FormationName;
  tone?: Tone;
  /** Gives the animation extra scroll to play out over. */
  long?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      data-chapter
      data-formation={formation}
      className={`chapter tone-${tone}${long ? " chapter-long" : ""}`}
    >
      <div className="chapter-pin">
        <div className="chapter-text">{children}</div>
      </div>
    </section>
  );
}

const shotId = (name: string) => name.toLowerCase().replace(/\W+/g, "-");

function ProjectChapter({ name }: { name: string }) {
  const p = project(name);
  return (
    <Chapter id={shotId(name)} formation="frame">
      <h3 className="project-name">{p.name}</h3>
      <p>{p.blurb}</p>
      <p className="stack">{p.stack.split(" · ").join(", ")}</p>
      {p.href ? (
        <a className="button" href={p.href} target="_blank" rel="noreferrer">
          Open {p.href.replace(/^https:\/\/(www\.)?/, "").replace(/\/.*/, "")}
        </a>
      ) : (
        <p className="status">{p.status}</p>
      )}
      {p.href && p.status !== "Live" && <p className="status">{p.status}</p>}
    </Chapter>
  );
}

/** In story order; the header shows `state` while the chapter is on screen. */
const STATES = [
  "not sent yet",
  "being signed",
  "signed",
  "signed",
  "being voted on",
  "final",
  "riding the market",
  "riding the market",
  "riding the market",
  "riding the market",
  "being scanned",
  "checked",
  "dropped",
  "found again",
  "back on track",
  "looking for a seat",
  "seated",
  "keeping the lamps lit",
  "still here",
  "still here",
  "arrived",
];

const SHOTS = [
  "Intertrain Web Wallet",
  "Intertrain Mobile Wallet",
  "Intertrain Chain",
  "WorldStreet Crypto Dashboard",
  "WorldStreet Forex",
  "Tsion Ark",
  "WorldStreet Store",
  "WatchUp",
  "Giver",
  "In This Town",
];

/** A heading whose letters come loose as its chapter scrolls. */
function LooseHeading({ children }: { children: string }) {
  let n = 0;
  return (
    <h2 className="loose" aria-label={children}>
      {children.split(" ").map((word, w) => (
        <span key={w} aria-hidden className="loose-word">
          {Array.from(word, (ch, i) => {
            const k = n++;
            return (
              <span
                key={i}
                style={
                  {
                    "--fall": ((k * 37) % 17) / 17,
                    "--turn": `${((k * 53) % 90) - 45}deg`,
                  } as CSSProperties
                }
              >
                {ch}
              </span>
            );
          })}
        </span>
      ))}
    </h2>
  );
}

/** Signs with a throwaway key. Nothing is stored and nothing leaves the page. */
async function sign(text: string): Promise<string | null> {
  if (!globalThis.crypto?.subtle) return null;
  const data = new TextEncoder().encode(text);
  try {
    const k = (await crypto.subtle.generateKey("Ed25519", false, [
      "sign",
      "verify",
    ])) as CryptoKeyPair;
    return toHex(new Uint8Array(await crypto.subtle.sign("Ed25519", k.privateKey, data)));
  } catch {
    // Older browsers have no Ed25519; P-256 makes the same point.
    const alg = { name: "ECDSA", namedCurve: "P-256", hash: "SHA-256" };
    const k = await crypto.subtle.generateKey(alg, false, ["sign", "verify"]);
    return toHex(new Uint8Array(await crypto.subtle.sign(alg, k.privateKey, data)));
  }
}

export default function Story() {
  const [typed, setTyped] = useState(DEFAULT_MESSAGE);
  const message = typed.trim() || DEFAULT_MESSAGE;
  const [chapter, setChapter] = useState(0);
  const [signature, setSignature] = useState<string | null>(null);

  const bytes = useMemo(() => sha256(message), [message]);
  const hex = useMemo(() => toHex(bytes), [bytes]);

  const rootRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const probeRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const engineRef = useRef<Engine | null>(null);

  useEffect(() => {
    const engine = startEngine({
      root: rootRef.current!,
      canvas: canvasRef.current!,
      stageProbe: probeRef.current!,
      nav: navRef.current!,
      onChapter: setChapter,
    });
    engineRef.current = engine;
    return () => engine.destroy();
  }, []);

  useEffect(() => {
    engineRef.current?.setMessage(bytes, toBits(bytes));
  }, [bytes]);

  const toSign = useDeferredValue(message);
  useEffect(() => {
    let live = true;
    const wait = setTimeout(() => {
      sign(toSign)
        .then((s) => live && setSignature(s))
        .catch(() => live && setSignature(null));
    }, 250);
    return () => {
      live = false;
      clearTimeout(wait);
    };
  }, [toSign]);

  const mail = `mailto:${profile.email}?subject=${encodeURIComponent(
    "From your portfolio",
  )}&body=${encodeURIComponent(message)}`;
  const whatsapp = `https://wa.me/${profile.phone.replace(/\D/g, "")}?text=${encodeURIComponent(message)}`;

  return (
    <>
      <header className="bar" ref={navRef}>
        <a href="#start">{profile.name}</a>
        <p className="bar-state" aria-hidden>
          <span className="bar-message">{message}</span>
          <span className="bar-status">{STATES[chapter]}</span>
        </p>
        <nav>
          <a href="#work">All work</a>
          <a href="#contact">Contact</a>
        </nav>
      </header>

      <div className="stage-probe" ref={probeRef} aria-hidden />
      <canvas className="squares" ref={canvasRef} aria-hidden />

      {SHOTS.map((name) => {
        const p = project(name);
        const picture = (
          <Image
            src={p.image!}
            alt={`${p.name} on screen`}
            sizes="(min-width: 900px) 50vw, 92vw"
            // Clipped shut, these never count as visible, so lazy loading would
            // only fetch them as the frame opens. Fetch early, but last in line.
            loading="eager"
            fetchPriority="low"
            className="shot-image"
          />
        );
        return (
          <div key={name} data-shot={shotId(name)} className="shot">
            {p.href ? (
              // The chapter's own button is the keyboard route to the same place.
              <a href={p.href} target="_blank" rel="noreferrer" tabIndex={-1}>
                {picture}
              </a>
            ) : (
              picture
            )}
          </div>
        );
      })}

      <main ref={rootRef}>
        <Chapter id="start" formation="grid">
          <h1>{profile.name}</h1>
          <p>
            I’m a fullstack and blockchain engineer in {profile.location}. For {profile.years}{" "}
            years I’ve built the systems a message like yours travels through.
          </p>
          <label className="message">
            <span>Write me a message, then scroll to send it</span>
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              onFocus={(e) => typed === DEFAULT_MESSAGE && e.target.select()}
              maxLength={80}
              autoComplete="off"
              spellCheck={false}
              enterKeyHint="done"
              onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            />
          </label>
          <p className="aside">
            The pattern is its SHA-256 fingerprint. Change one letter and the whole thing changes.
          </p>
        </Chapter>

        <Chapter id="sign" formation="key" long>
          <h2>First, you sign it.</h2>
          <p>
            A wallet proves a message is yours without ever showing its key. Your browser just did
            that for real, with a key it made a moment ago and won’t keep.
          </p>
          {signature && (
            <p className="readout">
              <span className="sr-only">Signature: </span>
              {signature}
            </p>
          )}
        </Chapter>
        <ProjectChapter name="Intertrain Web Wallet" />
        <ProjectChapter name="Intertrain Mobile Wallet" />

        <Chapter id="vote" formation="validators" long>
          <h2>Four validators vote on it.</h2>
          <p>
            Once three of the four agree, your message is final and nobody can rewrite it. That is
            how Intertrain works, the blockchain I built from the first line.
          </p>
          <p className="aside">This is a model running in your browser. The real one is live.</p>
        </Chapter>
        <ProjectChapter name="Intertrain Chain" />

        <Chapter id="market" formation="candles">
          <h2>Then the market moves.</h2>
          <p>
            These candles are drawn from your message. The ones on the platforms I build are drawn
            from live prices, with people’s money behind them.
          </p>
        </Chapter>
        <ProjectChapter name="WorldStreet Crypto Dashboard" />
        <ProjectChapter name="WorldStreet Forex" />
        <ProjectChapter name="Tsion Ark" />

        <Chapter id="scan" formation="scan" long>
          <h2>Nothing ships unchecked.</h2>
          <p>
            Before an app reaches a phone, its signature is verified and every file is scanned for
            malware. Yours is going through now.
          </p>
        </Chapter>
        <ProjectChapter name="WorldStreet Store" />

        <Chapter id="crash" formation="crash" tone="black" long>
          <LooseHeading>Then something breaks.</LooseHeading>
          <p>
            It always does. A bad deploy, a full disk, a server that stops answering at three in
            the morning.
          </p>
        </Chapter>
        <Chapter id="recover" formation="heartbeat">
          <h2>I built the thing that wakes you up.</h2>
          <p>
            WatchUp spots the failure, finds the line that caused it, and messages you before your
            users do.
          </p>
        </Chapter>
        <ProjectChapter name="WatchUp" />

        <Chapter id="tables" formation="tables" long>
          <h2>Some systems fill chairs.</h2>
          <p>
            On Giver, someone pays for a table and families nearby are seated at it for Saturday’s
            meal.
          </p>
        </Chapter>
        <ProjectChapter name="Giver" />

        <Chapter id="town" formation="town" tone="black" long>
          <h2>And one has a rule: keep the lamps lit.</h2>
          <p>
            Run a finger or cursor over the windows before the street goes dark. Every town in my game has a rule
            like this, and something that happens when you break it.
          </p>
        </Chapter>
        <ProjectChapter name="In This Town" />

        <section id="work" data-chapter data-formation="strip" className="chapter work tone-white">
          <h2>Everything else I’ve built</h2>
          <ul>
            {otherProjects.map((p) => (
              <li key={p.name}>
                <h3>
                  {p.href ? (
                    <a href={p.href} target="_blank" rel="noreferrer">
                      {p.name.split(" · ").join(", ")}
                    </a>
                  ) : (
                    p.name.split(" · ").join(", ")
                  )}
                </h3>
                <div>
                  <p>{p.blurb}</p>
                  <p className="stack">
                    {p.stack.split(" · ").join(", ")}. {p.status}.
                  </p>
                </div>
              </li>
            ))}
          </ul>
          <h2>What I work with</h2>
          <dl>
            {skillGroups.map((g) => (
              <div key={g.title}>
                <dt>{g.title}</dt>
                <dd>{g.items.join(", ")}</dd>
              </div>
            ))}
          </dl>
        </section>

        <Chapter id="contact" formation="grid">
          <h2>Your message made it.</h2>
          <blockquote>{message}</blockquote>
          <p>It’s ready but not sent. Pick how you’d like it to reach me.</p>
          <p className="actions">
            <a className="button" href={mail}>
              Email it
            </a>
            <a className="button" href={whatsapp} target="_blank" rel="noreferrer">
              WhatsApp it
            </a>
          </p>
          <ul className="elsewhere">
            <li>
              <a href={`mailto:${profile.email}`}>{profile.email}</a>
            </li>
            <li>
              <a href={profile.links[1].href}>Telegram</a>
            </li>
            <li>
              <a href={profile.links[0].href}>GitHub</a>
            </li>
          </ul>
          <p className="readout">
            <span className="sr-only">Fingerprint: </span>
            {hex}
          </p>
        </Chapter>
      </main>
    </>
  );
}
