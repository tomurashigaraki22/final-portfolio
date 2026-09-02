import type { StaticImageData } from "next/image";

// Imported rather than referenced by path: Next reads the real dimensions at
// build time and generates a blur placeholder for each one.
import avatarImg from "../../public/toms.jpg";
import watchupImg from "../../public/watchup.png";
import worldstreetImg from "../../public/worldstreet.png";
import versoImg from "../../public/verso.png";
import omnikitImg from "../../public/omnikit.png";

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
  phone: "+234 704 483 1729",
  links: [
    { label: "GitHub", href: "https://github.com/tomurashigaraki22" },
    { label: "Telegram", href: "https://t.me/dev_tomiwa" },
    { label: "WhatsApp", href: "https://wa.me/2347044831729" },
    { label: "Email", href: "mailto:devtomiwa9@gmail.com" },
  ],
};

export const skillGroups = [
  { title: "Backend", items: ["Node.js", "Python", "Django", "Flask", ".NET"] },
  { title: "Frontend", items: ["React", "Next.js", "TypeScript", "Tailwind"] },
  { title: "Mobile", items: ["React Native", "Expo"] },
  { title: "Blockchain", items: ["Solana", "Ethereum", "Sui", "WAXP"] },
  { title: "Infrastructure", items: ["AWS", "PostgreSQL", "MongoDB", "WebSocket"] },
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
};

/** Projects with a screenshot — shown large. */
export const featured: Project[] = [
  {
    name: "WatchUp",
    blurb:
      "Error tracking and API monitoring — live event ingestion, alerting and dashboards for production services.",
    stack: "Node.js · React · WebSocket",
    status: "Live",
    href: "https://watchup.site",
    image: watchupImg,
  },
  {
    name: "WorldStreetGold",
    blurb:
      "Trading platform with multi-chain integration. I built the trading and crypto side — spot and futures, order flow and settlement.",
    stack: "Hyperliquid · Node.js · Solana · Ethereum · Arbitrum",
    status: "Live",
    href: "https://worldstreetgold.com",
    image: worldstreetImg,
  },
  {
    name: "Verso",
    blurb:
      "Poetry platform hosting 12k+ poems, with search, collections and a writer community.",
    stack: "Next.js · MongoDB · Tailwind",
    status: "Live",
    href: "https://verso.watchup.site",
    image: versoImg,
  },
  {
    name: "Omnikit",
    blurb:
      "An all-in-one web3 RAD system — the building blocks for shipping on-chain products fast.",
    stack: "Web3 · TypeScript",
    status: "In progress",
    href: "https://omnikit.watchup.site",
    image: omnikitImg,
  },
];

/** Everything else — shown as compact rows. */
export const otherProjects: Project[] = [
  {
    name: "Clona",
    blurb: "Backend engineering — May 2026 to present. In development.",
    stack: "Backend",
    status: "In development",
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
    blurb: "A credential management system built on the Sui blockchain.",
    stack: "Sui · React · Web3",
    status: "In development",
  },
  {
    name: "Creative Learning System",
    blurb: "A school management system — students, staff, results and fees.",
    stack: "Django · PostgreSQL",
    status: "Shipped",
    href: "https://creativelearningsystem.com",
  },
  {
    name: "Keyperion Softphone",
    blurb:
      "Private company communication platform facilitating secure calls and messages. Internal app — no public URL.",
    stack: "WebRTC · .NET",
    status: "Shipped",
  },
  {
    name: "WatchUp Server Agent",
    blurb:
      "Lightweight agent that runs on your servers and streams health, resource and process metrics back to WatchUp.",
    stack: "Node.js · WebSocket",
    status: "Live",
  },
];

export const projects: Project[] = [...featured, ...otherProjects];

export const alsoBuilt = otherProjects.map((p) => p.name);

export const experience = [
  {
    role: "Backend Engineer",
    org: "Clona",
    period: "May 2026 — Present",
    note: "Backend systems and services.",
  },
  {
    role: "Fullstack Engineer",
    org: "Creative Learning System",
    period: "— Aug 2026",
    note: "School management platform.",
  },
];
