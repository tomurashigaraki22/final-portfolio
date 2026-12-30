import type { ReactNode } from "react";
import Image from "next/image";
import { featured, otherProjects, profile, skillGroups, type Project } from "./_data/content";
import { OWL_BODY, OWL_EYES, OWL_PUPILS, OWL_VIEWBOX } from "./_solid/owl";
import Stage from "./_solid/Stage";
import Word from "./_solid/Word";
import intertrain from "../public/screens/intertrain.webp";
import phoneMarket from "../public/screens/phone-market.webp";
import phoneSend from "../public/screens/phone-wallet-send.webp";
import phoneWallet from "../public/screens/phone-wallet.webp";
import tsion from "../public/screens/tsion-ark.webp";
import watchup from "../public/screens/watchup.webp";
import worldstreet from "../public/screens/worldstreet.webp";

const named = (name: string): Project => {
  const p = featured.find((x) => x.name === name);
  if (!p) throw new Error(`No featured project called ${name}`);
  return p;
};
const host = (href: string) => new URL(href).host.replace(/^www\./, "");
const list = (s: string) => s.split(" · ").join(", ");
const link = (label: string) => profile.links.find((l) => l.label === label)!.href;
const more = ["Giver", "In This Town", "WorldStreet Forex", "WorldStreet Store", "Intertrain Mobile Wallet"].map(named);

function Visit({ to }: { to?: string }) {
  return to ? <a className="visit" href={to} target="_blank" rel="noreferrer">{host(to)}</a> : null;
}
function Panel({ id, children, side, first }: { id: string; children: ReactNode; side?: ReactNode; first?: boolean }) {
  return (
    <section className={`panel panel-${id}`} data-panel={id} data-on={first ? "" : undefined}>
      {children}
      {side}
    </section>
  );
}
function Say({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="say copy">
      <h2>{title}</h2>
      {children}
    </div>
  );
}
const wide = "(min-width: 60rem) 64vw, 92vw";
const phone = "(min-width: 60rem) 20rem, 45vw";

export default function Home() {
  return (
    <>
      <div className="opening" aria-hidden="true">
        <svg viewBox={OWL_VIEWBOX} className="owl">
          <path d={OWL_BODY} fill="currentColor" fillRule="evenodd" />
          {OWL_PUPILS.map((d) => <path key={d.slice(0, 12)} d={d} fill="currentColor" />)}
          {OWL_EYES.map((e) => <circle key={e.cx} className="owl-lid" cx={e.cx} cy={e.cy} r={e.r} fill="currentColor" />)}
        </svg>
      </div>
      <a className="skip" href="#work">Skip to the full list</a>
      <main id="top">
        <Stage>
          <nav className="top" aria-label="Main">
            <a href="#work">All my work</a>
            <a href={link("Email")}>Email me</a>
          </nav>
          <Panel id="name" first>
            <h1><span className="sr">{profile.name}</span><Word text="Tomiwa" /><Word text="Raphael" /></h1>
            <div className="copy">
              <p>Fullstack and blockchain engineer. I own WatchUp, and I built Intertrain from the chain up.</p>
              <p className="quiet">{profile.location}</p>
            </div>
          </Panel>
          <Panel id="watchup" side={<div className="shots"><Image src={watchup} alt="WatchUp’s home page" sizes={wide} priority /><div data-fig /></div>}>
            <Say title="WatchUp">
              <p>My own company. When your app breaks, it wakes you up and shows you why.</p>
              <Visit to={named("WatchUp").href} />
            </Say>
          </Panel>
          <Panel id="intertrain" side={<div className="shots"><Image src={intertrain} alt="Intertrain’s home page" sizes={wide} /><div data-fig /></div>}>
            <Say title="Intertrain">
              <p>WorldStreet’s own blockchain. I built all of it, from the chain in Rust to the explorer and the wallets.</p>
              <Visit to={named("Intertrain Chain").href} />
            </Say>
          </Panel>
          <Panel id="kash" side={
            <div className="shots pair">
              <Image src={phoneWallet} alt="Kash Wallet’s welcome screen" sizes={phone} />
              <Image src={phoneSend} alt="Kash Wallet, sending money across borders" sizes={phone} />
              <div data-fig />
            </div>
          }>
            <Say title="Kash Wallet">
              <p>Send money, pay bills and trade, with a key only you hold. Not even I can get in.</p>
              <Visit to={named("Intertrain Web Wallet").href} />
            </Say>
          </Panel>
          <Panel id="worldstreet" side={<div className="shots"><Image src={worldstreet} alt="WorldStreet’s trading dashboard" sizes={wide} /><Image className="over" src={phoneMarket} alt="The same dashboard on a phone" sizes={phone} /><div data-fig /></div>}>
            <Say title="WorldStreet">
              <p>Trade crypto straight from your own wallet. I lead the blockchain side.</p>
              <Visit to={named("WorldStreet Crypto Dashboard").href} />
            </Say>
          </Panel>
          <Panel id="tsion" side={<div className="shots"><Image src={tsion} alt="Tsion Ark’s home page" sizes={wide} /><div data-fig /></div>}>
            <Say title="Tsion Ark">
              <p>Stocks, gold and crypto, bought in naira. On the team, I built the encrypted wallet storage.</p>
              <Visit to={named("Tsion Ark").href} />
            </Say>
          </Panel>
          <Panel id="more" side={
            <ul className="wall">
              {more.map((p) => (
                <li key={p.name}>
                  <Image src={p.image!} alt="" sizes="(min-width: 60rem) 30vw, 45vw" />
                  {p.href ? <a href={p.href} target="_blank" rel="noreferrer">{p.name}</a> : <span>{p.name}</span>}
                </li>
              ))}
            </ul>
          }>
            <Say title="And more">
              <p>A giving app, a 3D game, a forex terminal, an app store and a wallet for your phone.</p>
            </Say>
          </Panel>
          <Panel id="talk">
            <h2><span className="sr">Say hello</span><Word text="Say" /><Word text="hello" /></h2>
            <div className="copy">
              <p>{profile.years} years in. Tell me what you want built.</p>
              <div className="row">
                <a className="button" href={link("Email")}>{profile.email}</a>
                <a className="visit" href={link("WhatsApp")} target="_blank" rel="noreferrer">WhatsApp</a>
                <a className="visit" href={link("Telegram")} target="_blank" rel="noreferrer">Telegram</a>
              </div>
            </div>
          </Panel>
        </Stage>

        <section id="work" className="work">
          <h2>Everything I’ve worked on</h2>
          <div className="rows">
            {[...featured, ...otherProjects].map((p) => (
              <details key={p.name} name="work">
                <summary><span>{list(p.name)}</span> <small>{p.status}</small></summary>
                <div className="entry">
                  <p>{p.blurb}</p>
                  <p className="quiet">{list(p.stack)}</p>
                  {p.href && <Visit to={p.href} />}
                </div>
              </details>
            ))}
          </div>
          <div className="tools">
            {skillGroups.map((g) => (
              <div key={g.title}><h3>{g.title}</h3><p>{g.items.join(", ")}</p></div>
            ))}
          </div>
          <footer>
            <a href={link("Email")}>{profile.email}</a>
            <a href={link("GitHub")} target="_blank" rel="noreferrer">GitHub</a>
            <a href="#top">Back to the top</a>
          </footer>
        </section>
      </main>
    </>
  );
}
