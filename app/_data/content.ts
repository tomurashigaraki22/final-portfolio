import type { StaticImageData } from "next/image";

// Imported rather than referenced by path: Next reads the real dimensions at
// build time and generates a blur placeholder for each one.
import avatarImg from "../../public/toms.jpg";
import watchupImg from "../../public/watchup.png";
import cryptoImg from "../../public/worldstreet-crypto.png";
import forexImg from "../../public/worldstreet-forex.png";
import arkImg from "../../public/ark.png";
import intertrainImg from "../../public/intertrain.png";
import webWalletImg from "../../public/intertrain-web-wallet.png";
import mobileWalletImg from "../../public/intertrain-mobile-wallet.png";
import storeImg from "../../public/worldstreet-store.png";
import giverImg from "../../public/giver.png";
import townImg from "../../public/in-this-town.png";

export const profile = {
  name: "Tomiwa Raphael",
  handle: "devtomiwa",
  role: "Fullstack & Blockchain Engineer",
  years: "8+",
  avatar: avatarImg,
  tagline: "Building production systems that scale — across web, mobile and chain.",
  bio: "Software engineer with 8+ years shipping production systems across web, mobile and blockchain. Based in Port Harcourt, Nigeria. I care about architecture, performance and code that stays resilient under load.",
  location: "Port Harcourt, Nigeria",
  email: "devtomiwa9@gmail.com",
  altEmail: "devtomiwa@watchup.space",
  phone: "+234 704 312 7894",
  links: [
    { label: "GitHub", href: "https://github.com/tomurashigaraki22" },
    { label: "Telegram", href: "https://t.me/dev_tomiwa" },
    { label: "WhatsApp", href: "https://wa.me/2347044831729" },
    { label: "Email", href: "mailto:devtomiwa9@gmail.com" },
  ],
};

export const skillGroups = [
  {
    title: "Backend",
    items: ["Node.js", "Python", "Go", "Rust", "Django", "Flask", ".NET"],
  },
  { title: "Frontend", items: ["React", "Next.js", "TypeScript", "Tailwind"] },
  { title: "Mobile", items: ["React Native", "Expo"] },
  {
    title: "Blockchain",
    items: ["Solana", "Ethereum & EVM", "Sui", "TON", "Tron", "WAXP"],
  },
  {
    title: "Infrastructure",
    items: ["AWS", "Docker", "PostgreSQL", "MySQL", "MongoDB", "Redis", "WebSocket"],
  },
];

export const skills = skillGroups.flatMap((g) => g.items);

export const stats = [
  { value: "8+", label: "Years shipping" },
  { value: "12+", label: "Products built" },
  { value: "4", label: "Chains worked on" },
];

export type Project = {
  name: string;
  blurb: string;
  stack: string;
  status: string;
  href?: string;
  image?: StaticImageData;
  /** Phone screens rather than a web page: shown without browser chrome. */
  mobile?: boolean;
};

/** Projects with a screenshot — shown large. */
export const featured: Project[] = [
  {
    name: "WatchUp",
    blurb:
      "My own product: error tracking, uptime and API monitoring for production services. Logs, traces, session replay and status pages, with alerts by email, Slack, Telegram, Discord and WhatsApp.",
    stack: "Next.js · Flask · Go · MySQL · Redis",
    status: "Live",
    href: "https://watchup.dev",
    image: watchupImg,
  },
  {
    name: "WorldStreet Crypto Dashboard",
    blurb:
      "Trade crypto from your own wallet: spot on Solana and EVM chains, perpetual futures, swaps, and buying and selling with local money. I lead the blockchain side and built the multi-chain wallet backend behind it.",
    stack: "Next.js · Express · MongoDB · Solana · EVM · Hyperliquid",
    status: "Live",
    href: "https://crypto.worldstreetgold.com",
    image: cryptoImg,
  },
  {
    name: "WorldStreet Forex",
    blurb:
      "A forex platform in two parts: a dashboard for accounts and funding, and WT5, a browser trading terminal with live charts and one-click orders. A double-entry ledger tracks every balance.",
    stack: "Next.js · Hono · WebSocket · MongoDB · Redis",
    status: "In beta",
    href: "https://forex-new.worldstreetgold.com/wt5",
    image: forexImg,
  },
  {
    name: "Tsion Ark",
    blurb:
      "An onchain superapp for stocks, gold, crypto and real-world assets, funded in naira. On the team, I built the encrypted wallet storage service and worked on gas sponsorship, bank deposits and withdrawals.",
    stack: "Next.js · TypeScript · Rust · Solana · Base",
    status: "Live",
    href: "https://www.tsionark.com",
    image: arkImg,
  },
  {
    name: "Intertrain Chain",
    blurb:
      "WorldStreet's own Layer 1 blockchain, with fast finality, native tokens and support for Ethereum tooling. I built all of it: the chain itself, the smart-contract platform, the token launchpad, the explorer and the wallets.",
    stack: "Rust · EVM · Ed25519",
    status: "Live",
    image: intertrainImg,
    href: "https://intertrain.online",
  },
  {
    name: "Intertrain Web Wallet",
    blurb:
      "A self-custody wallet for the Intertrain chain, live as Kash Wallet. Hold Kash, send money, pay bills and trade peer to peer, unlocked with a passkey or PIN.",
    stack: "Next.js · TypeScript · TanStack Query · Passkeys",
    status: "Live",
    href: "https://intertrain.worldstreetgold.com",
    image: webWalletImg,
    mobile: true,
  },
  {
    name: "Intertrain Mobile Wallet",
    blurb:
      "The same wallet as a native app. Keys stay on the phone, with a P2P market, bill payments, QR scanning and over-the-air updates.",
    stack: "React Native · Expo · Ed25519",
    status: "Coming soon",
    image: mobileWalletImg,
    mobile: true,
  },
  {
    name: "WorldStreet Store",
    blurb:
      "An app store for WorldStreet's Android apps. Every release is signature-checked and malware-scanned before it goes live, and installed apps update themselves through an SDK I published on npm.",
    stack: "Next.js · PostgreSQL · Docker · Expo",
    status: "Live",
    href: "https://store.worldstreetgold.com",
    image: storeImg,
  },
  {
    name: "Giver",
    blurb:
      "A giving app: fund a person, a project or an idea, or sponsor a Saturday meal for a family nearby. I built the mobile app, the API and the admin dashboard.",
    stack: "React Native · Expo · Fastify · PostgreSQL · Paystack",
    status: "In development",
    image: giverImg,
    mobile: true,
  },
  {
    name: "In This Town",
    blurb:
      "A 3D exploration game that runs in the browser. Every town has a strange rule: learn it, keep it, or find out why.",
    stack: "Next.js · React Three Fiber · Rapier · PostgreSQL",
    status: "Live",
    href: "https://inthistownverse.online",
    image: townImg,
  },
];

/** Everything else — shown as compact rows. */
export const otherProjects: Project[] = [
  {
    name: "WatchUp SDKs",
    blurb:
      "Eleven packages, from browser, Node.js and React Native to Python, Go and .NET, plus a setup CLI and an MCP server.",
    stack: "TypeScript · Python · Go · .NET",
    status: "Live",
    href: "https://www.npmjs.com/package/@watchupltd/node",
  },
  {
    name: "WatchUp Mobile",
    blurb:
      "The on-call companion: see what is down, get paged and acknowledge from your phone.",
    stack: "React Native · Expo",
    status: "In development",
  },
  {
    name: "WatchUp Server Agent",
    blurb:
      "Lightweight agent that runs on your servers and streams health, resource and process metrics back to WatchUp.",
    stack: "Go",
    status: "Live",
  },
  {
    name: "WorldStreet Mobile",
    blurb:
      "The trading dashboard as a phone app, with on-device wallet setup, Face ID unlock and deposits from any chain.",
    stack: "React Native · Expo · Solana · EVM",
    status: "In development",
  },
  {
    name: "WorldStreet Copy Trading",
    blurb:
      "A service that mirrors a lead trader's orders. Users sign trade-only permissions with order, daily and leverage caps; it can never withdraw.",
    stack: "TypeScript · EIP-712 · Hyperliquid",
    status: "In development",
  },
  {
    name: "WorldStreetGold",
    blurb:
      "The main WorldStreet platform. I built much of the trading and crypto side: spot, futures, order flow and settlement.",
    stack: "Next.js · Solana · Ethereum · Arbitrum",
    status: "Live",
    href: "https://worldstreetgold.com",
  },
  {
    name: "TsionMarket",
    blurb:
      "A crypto spot trading platform, backend and web app, with wallet ownership proofs, live portfolio updates and an arcade.",
    stack: "TanStack Start · Express · MySQL · Solana",
    status: "Shipped",
  },
  {
    name: "Omnikit",
    blurb:
      "A multi-chain wallet SDK: one interface for connecting, signing, balances and transactions. Published on npm.",
    stack: "Web3 · TypeScript",
    status: "In progress",
    href: "https://www.npmjs.com/package/@watchupltd/omnikit",
  },
  {
    name: "Verso",
    blurb:
      "Poetry platform hosting 12k+ poems, with search, collections and a writer community.",
    stack: "Next.js · MongoDB · Tailwind",
    status: "Shipped",
  },
  {
    name: "tomsdb",
    blurb:
      "A SQL database server written from scratch, with transactions, joins, a TCP protocol and write-ahead logging.",
    stack: "Go",
    status: "Open source",
    href: "https://github.com/tomurashigaraki22/tomsdb",
  },
  {
    name: "Tewa",
    blurb:
      "A stablecoin app with naira cash-out, passkey sign-in, spending limits and a referral programme.",
    stack: "Next.js · Node.js · Solana · Base",
    status: "Shipped",
  },
  {
    name: "VAROnChain",
    blurb:
      "A World Cup companion that checks live score events against proofs on Solana.",
    stack: "Next.js · Anchor · Solana",
    status: "Hackathon",
  },
  {
    name: "Clona",
    blurb:
      "Go ingestion service that tracks and ranks the top 250 traders on a perpetuals exchange, for a copy-trading product.",
    stack: "Go · ClickHouse · PostgreSQL · Redis",
    status: "Past work",
  },
  {
    name: "Ripplebids · Ripplevids · Rippletrades",
    blurb:
      "An intertwined crypto ecosystem — a bidding marketplace, a short-form video platform and a trading surface over one shared account and wallet layer. Since rebranded as Ripple-Verse; past work, no longer involved.",
    stack: "React Native · Node.js · AWS",
    status: "Past work",
  },
  {
    name: "BlockCred",
    blurb:
      "A credential management system built on the Sui blockchain.",
    stack: "Sui · React · Web3",
    status: "In development",
  },
  {
    name: "Steadfast",
    blurb:
      "Store backend for a Lagos e-commerce company, with product search by image and text.",
    stack: "Python · Flask · CLIP · FAISS",
    status: "Past work",
  },
  {
    name: "Drop",
    blurb:
      "A ride-hailing app with live ride updates, driver and rider chat, and voice calls.",
    stack: "React Native · Flask · Socket.IO",
    status: "Past work",
  },
  {
    name: "MyTicketSeller",
    blurb:
      "Backend work on an event ticketing platform.",
    stack: "Flask · Socket.IO",
    status: "Past work",
  },
  {
    name: "Creative Learning System",
    blurb:
      "School management system for students, staff, results and fees. I joined as the initial, sole backend engineer and left in 2026.",
    stack: "Django · PostgreSQL",
    status: "Past work",
    href: "https://creativelearningsystem.com",
  },
  {
    name: "Keyperion Softphone",
    blurb:
      "Private company communication platform facilitating secure calls and messages. Internal app — no public URL.",
    stack: "WebRTC · .NET",
    status: "Shipped",
  },
];

export const projects: Project[] = [...featured, ...otherProjects];

export const alsoBuilt = otherProjects.map((p) => p.name);

export const experience = [
  {
    role: "Backend Engineer",
    org: "Clona",
    period: "May — Sep 2026",
    note: "Backend systems and services.",
  },
  {
    role: "Sole Backend Engineer",
    org: "Creative Learning System",
    period: "— Aug 2026",
    note: "School management platform.",
  },
];
