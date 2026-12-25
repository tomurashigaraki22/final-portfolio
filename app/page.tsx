import { featured, otherProjects, profile, skillGroups, type Project } from "./_data/content";
import watchup from "../public/screens/watchup.webp";
import intertrain from "../public/screens/intertrain.webp";
import worldstreet from "../public/screens/worldstreet.webp";
import tsion from "../public/screens/tsion-ark.webp";
import phoneChain from "../public/screens/phone-chain.webp";
import phoneWallet from "../public/screens/phone-wallet.webp";
import phoneSend from "../public/screens/phone-wallet-send.webp";
import phoneMarket from "../public/screens/phone-market.webp";
import Hero from "./_site/Hero";
import { Closing, Dock, MoreWork, Opening, Parts, Reading, Stage, type More, type Part, type Show } from "./_site/Scenes";

const named = (name: string): Project => {
  const p = featured.find((x) => x.name === name);
  if (!p) throw new Error(`No featured project called ${name}`);
  return p;
};
const host = (href?: string) => href && new URL(href).host.replace(/^www\./, "");
const list = (s: string) => s.split(" · ").join(", ");
const link = (label: string) => profile.links.find((l) => l.label === label)!.href;
const chains = skillGroups.find((g) => g.title === "Blockchain")!.items;

const show = (from: string, rest: Omit<Show, "href" | "host">): Show => {
  const p = named(from);
  return { ...rest, href: p.href, host: host(p.href) };
};
const shows: Show[] = [
  show("WatchUp", {
    name: "WatchUp",
    role: "My own product",
    line: "Know what broke before your users do.",
    notes: ["Errors, uptime and APIs in one place", "Session replay and status pages", "Alerts by email, Slack, Telegram, Discord and WhatsApp"],
    tint: "#11a259",
    image: watchup,
  }),
  show("Intertrain Chain", {
    name: "Intertrain",
    role: "WorldStreet’s chain, built entirely by me",
    line: "A blockchain, from the first line.",
    notes: ["A Layer 1 in Rust with its own validators", "Runs Ethereum contracts and tooling", "Explorer and token launchpad included"],
    tint: "#e0a400",
    image: intertrain,
  }),
  show("Intertrain Web Wallet", {
    name: "Kash Wallet",
    role: "The web wallet for Intertrain",
    line: "Money you hold the only key to.",
    notes: ["Keys stay with their owner", "Opens with a passkey or a PIN", "Send money, pay bills, trade peer to peer"],
    tint: "#6f8796",
    phones: [phoneWallet, phoneSend],
  }),
  show("WorldStreet Crypto Dashboard", {
    name: "WorldStreet",
    role: "I lead the blockchain side",
    line: "Trade from your own wallet.",
    notes: ["Spot on Solana and EVM chains", "Perpetual futures and swaps", "Buy and sell with local money"],
    tint: "#d9a21b",
    image: worldstreet,
  }),
  show("Tsion Ark", {
    name: "Tsion Ark",
    role: "Engineer on the team",
    line: "Stocks, gold and crypto, in naira.",
    notes: ["I built its encrypted wallet storage", "I worked on gas sponsorship", "And on bank deposits and withdrawals"],
    tint: "#8b8f94",
    image: tsion,
  }),
];

const parts: Part[] = [
  { title: "The chain", text: "Consensus, validators, smart contracts, and an explorer that shows every block.", note: "3 of 4 validators must agree. I don’t get a casting vote.", image: phoneChain, alt: "The Intertrain block explorer on a phone" },
  { title: "The wallet", text: "Self-custody on web and mobile, opened with a passkey, a PIN or a face.", note: "if I can see your key, I built it wrong", image: phoneWallet, alt: "Kash Wallet on a phone" },
  { title: "The market", text: "Spot, perpetuals, swaps and copy trading, with naira in and naira out.", note: "prices move. The ledger still has to add up.", image: phoneMarket, alt: "The WorldStreet trading app on a phone" },
];

const more = (from: string, kind: string): More => {
  const p = named(from);
  return { name: p.name, kind, blurb: p.blurb, status: p.status, image: p.image!, href: p.href, host: host(p.href) };
};
const mores: More[] = [
  more("Giver", "Giving app"),
  more("In This Town", "3D browser game"),
  more("WorldStreet Forex", "Trading terminal"),
  more("WorldStreet Store", "App store"),
  more("Intertrain Mobile Wallet", "Native wallet"),
];

export default function Home() {
  return (
    <>
      <a className="skip" href="#work">Skip to the work</a>
      <Opening />
      <Hero name={profile.name} email={profile.email} />

      <main>
        <Reading
          text={`Most teams hire one person for the chain, another for the wallet, and a third for the screen people tap. I do all three, then I stay up and watch it. ${profile.years} years of building, and I still read the logs myself.`}
          note="nobody else to blame, which helps"
        />

        <Stage shows={shows} />

        <section id="build" className="block">
          <div className="head">
            <h2>One engineer, from the block to the button.</h2>
            <p>I’ve worked with {chains.slice(0, -1).join(", ")} and {chains.at(-1)}, then built a whole chain from scratch.</p>
          </div>
          <Parts parts={parts} />
        </section>

        <section className="block" aria-labelledby="more">
          <div className="head">
            <h2 id="more">Not everything needs a blockchain.</h2>
            <p>Some of it needs a kitchen table, a game engine or a faster chart.</p>
          </div>
          <MoreWork items={mores} />
        </section>

        <section className="block ledger" id="ledger" aria-labelledby="ledger-title">
          <div className="head">
            <h2 id="ledger-title">The rest of the ledger.</h2>
            <p>{otherProjects.length} more projects. Open any line.</p>
          </div>
          <div className="entries">
            {otherProjects.map((p) => (
              <details key={p.name} name="ledger">
                <summary><span>{list(p.name)}</span> <small>{p.status}</small></summary>
                <div className="entry">
                  <p>{p.blurb}</p>
                  <p className="soft">{list(p.stack)}</p>
                  {p.href && <a href={p.href} target="_blank" rel="noreferrer">Visit {host(p.href)}</a>}
                </div>
              </details>
            ))}
          </div>
        </section>
      </main>

      <Closing>
        <h2>Building something that can’t go down?</h2>
        <div className="actions">
          <a className="button" href={link("Email")}>{profile.email}</a>
          <a className="button button-line" href={link("WhatsApp")} target="_blank" rel="noreferrer">WhatsApp</a>
          <a className="button button-line" href={link("Telegram")} target="_blank" rel="noreferrer">Telegram</a>
          <a className="button button-line" href={link("GitHub")} target="_blank" rel="noreferrer">GitHub</a>
        </div>
        <p className="note">I answer these myself</p>
        <p className="signature" aria-hidden="true">Tomiwa Raphael</p>
      </Closing>
      <Dock />
    </>
  );
}
