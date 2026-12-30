import type { ReactNode } from "react";
import { getImageProps, type StaticImageData } from "next/image";
import { featured, otherProjects, profile, skillGroups, type Project } from "./_data/content";
import worldstreet from "../public/screens/worldstreet.webp";
import tsion from "../public/screens/tsion-ark.webp";
import phoneWallet from "../public/screens/phone-wallet.webp";
import phoneSend from "../public/screens/phone-wallet-send.webp";
import FilmStage, { Fix, Height } from "./_city/Film";

const named = (name: string): Project => {
  const p = featured.find((x) => x.name === name);
  if (!p) throw new Error(`No featured project called ${name}`);
  return p;
};
const host = (href?: string) => href && new URL(href).host.replace(/^www\./, "");
const list = (s: string) => s.split(" · ").join(", ");
const link = (label: string) => profile.links.find((l) => l.label === label)!.href;
const sized = (src: StaticImageData, width: number) => getImageProps({ src, alt: "", width, height: Math.round((width * src.height) / src.width) }).props.src;

const shops = ["Giver", "In This Town", "WorldStreet Forex", "WorldStreet Store", "Intertrain Mobile Wallet"].map(named);
const look = {
  screens: { wallet: phoneWallet.src, send: phoneSend.src, worldstreet: worldstreet.src, tsion: tsion.src },
  shops: shops.map((p) => ({ name: p.name.replace("Intertrain Mobile Wallet", "Kash Mobile"), src: sized(p.image!, 640) })),
};

function Visit({ to, children }: { to?: string; children?: ReactNode }) {
  return to ? <a className="button" href={to} target="_blank" rel="noreferrer">{children ?? `Visit ${host(to)}`}</a> : null;
}
function Scene({ id, long, far, low, children }: { id: string; long?: boolean; far?: boolean; low?: boolean; children: ReactNode }) {
  return (
    <section id={id} data-shot={id} className={`shot${long ? " long" : ""}${far ? " far" : ""}${low ? " low" : ""}`}>
      <div className="words" data-words>{children}</div>
    </section>
  );
}

export default function Home() {
  return (
    <FilmStage look={look}>
      <main id="top">
        <Scene id="city">
          <h1>I build things that stay on all night.</h1>
          <p>I’m {profile.name}, a fullstack and blockchain engineer in {profile.location}. I also own WatchUp. Scroll in, one of these windows is yours.</p>
        </Scene>
        <Scene id="window">
          <h2>This one.</h2>
          <p>Your light came on when you got here. Say it’s your app: people inside, orders coming in, everything working.</p>
        </Scene>
        <Scene id="dark">
          <h2>Then, one night, it isn’t.</h2>
          <p>Nobody calls. Your customers just leave, and you find out over breakfast.</p>
        </Scene>
        <Scene id="owl">
          <h2>Unless something’s awake.</h2>
          <p>This is WatchUp, my company. It watches your websites, servers and APIs, and wakes you on email, Slack, Telegram, Discord or WhatsApp.</p>
          <Visit to={named("WatchUp").href} />
        </Scene>
        <Scene id="found" low>
          <h2>One dark window in a whole city.</h2>
          <p>Errors, uptime, logs, traces and session replay in one place, so it can show you which one, and why.</p>
        </Scene>
        <Scene id="fix" far><Fix /></Scene>
        <Scene id="chain" far>
          <h2>I also built a blockchain.</h2>
          <p>Intertrain is WorldStreet’s own chain, and I wrote all of it: the chain in Rust, its smart contracts, the token launchpad, the explorer and the wallets.</p>
          <Height />
          <Visit to={named("Intertrain Chain").href} />
        </Scene>
        <Scene id="wallet">
          <h2>And the wallet people carry it in.</h2>
          <p>Kash Wallet is how they hold Intertrain’s money: on the way home, at a crossing, one-handed.</p>
        </Scene>
        <Scene id="phone">
          <h2>Only they hold the key.</h2>
          <p>It opens with a passkey or a PIN, then sends money, pays bills and trades person to person. I built it so not even I can get in.</p>
          <Visit to={named("Intertrain Web Wallet").href} />
        </Scene>
        <Scene id="worldstreet">
          <h2>Trading that never holds your money.</h2>
          <p>At WorldStreet I lead the blockchain side: spot on Solana and EVM chains, perpetual futures and swaps, all from your own wallet.</p>
          <Visit to={named("WorldStreet Crypto Dashboard").href} />
        </Scene>
        <Scene id="tsion" far>
          <h2>Stocks, gold and crypto, in naira.</h2>
          <p>On the Tsion Ark team I built the encrypted wallet storage, and worked on gas sponsorship, bank deposits and withdrawals.</p>
          <Visit to={named("Tsion Ark").href} />
        </Scene>
        <Scene id="shops" long low>
          <h2>Smaller places, same hours.</h2>
          <ul>
            {shops.map((p) => (
              <li key={p.name}>
                {p.href ? <a href={p.href} target="_blank" rel="noreferrer">{p.name}</a> : <span>{p.name}</span>} <small>{p.status}</small>
              </li>
            ))}
          </ul>
        </Scene>
        <Scene id="morning">
          <h2>Morning. Everything’s still up.</h2>
          <p>The best night’s work is the kind nobody hears about. I’ve been doing it for {profile.years} years.</p>
        </Scene>
        <Scene id="plot">
          <h2>This plot is empty.</h2>
          <p>Tell me what goes here.</p>
          <div className="row">
            <a className="button" href={link("Email")}>{profile.email}</a>
            <a className="button" href={link("WhatsApp")} target="_blank" rel="noreferrer">WhatsApp</a>
            <a className="button" href={link("Telegram")} target="_blank" rel="noreferrer">Telegram</a>
          </div>
        </Scene>
      </main>

      <section id="directory" className="directory">
        <div className="lobby">
          <h2>Everyone in the building</h2>
          <div className="floors">
            {[...featured, ...otherProjects].map((p) => (
              <details key={p.name} name="floor">
                <summary><span>{list(p.name)}</span> <small>{p.status}</small></summary>
                <div className="entry">
                  <p>{p.blurb}</p>
                  <p>{list(p.stack)}</p>
                  {p.href && <a href={p.href} target="_blank" rel="noreferrer">Visit {host(p.href)}</a>}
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
            <a href="#top">Back to the night</a>
          </footer>
        </div>
      </section>
    </FilmStage>
  );
}
