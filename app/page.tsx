import Image from "next/image";
import DustBackdrop from "./_components/DustBackdrop";
import SmoothScroll from "./_components/SmoothScroll";
import {
  profile,
  featured,
  otherProjects,
  skillGroups,
  type Project,
} from "./_data/content";

const pane =
  "rounded-3xl border border-black/[0.06] bg-white/55 backdrop-blur-2xl shadow-[0_1px_1px_rgba(0,0,0,0.03),0_20px_50px_-24px_rgba(0,0,0,0.25)]";

function Corners() {
  const dot = "absolute h-2 w-2 rounded-full bg-black/10";
  console.log("MAINAWdnAWd AWDAWDAWd")
  return (
    <>
      <span className={`${dot} left-3 top-3`} />
      <span className={`${dot} right-3 top-3`} />
      <span className={`${dot} bottom-3 left-3`} />
      <span className={`${dot} bottom-3 right-3`} />
    </>
  );
}

function StatusChip({ status }: { status: string }) {
  const live = status === "Live";
  return (
    <span
      className={`shrink-0 rounded-full border px-2.5 py-1 text-[11px] ${
        live
          ? "border-emerald-600/20 bg-emerald-50 text-emerald-700"
          : "border-black/[0.07] bg-neutral-50 text-neutral-500"
      }`}
    >
      {status}
    </span>
  );
}

/**
 * Section label. On wide screens it sits in the left rail and sticks while
 * its section scrolls past, so the eye has a fixed thing to read against.
 */
function SectionLabel({ index, title }: { index: string; title: string }) {
  return (
    <div className="lg:sticky lg:top-28">
      <div className="flex items-center gap-4 lg:flex-col lg:items-start lg:gap-2">
        <span className="font-mono text-xs text-neutral-300">{index}</span>
        <h2 className="text-xs uppercase tracking-[0.25em] text-neutral-400">
          {title}
        </h2>
        <span className="h-px flex-1 bg-black/[0.07] lg:hidden" />
      </div>
    </div>
  );
}

/** A section: label in the left rail, content in the wide column. */
function Row({
  index,
  title,
  id,
  children,
}: {
  index: string;
  title: string;
  id?: string;
  children: React.ReactNode;
}) {
  return (
    <section
      id={id}
      className="mt-24 scroll-mt-28 lg:mt-32 lg:grid lg:grid-cols-[180px_minmax(0,1fr)] lg:gap-12"
    >
      <SectionLabel index={index} title={title} />
      <div className="mt-8 lg:mt-0">{children}</div>
    </section>
  );
}

/** Featured project: screenshot and copy side by side, alternating sides. */
function FeaturedRow({ p, flip }: { p: Project; flip: boolean }) {
  const Wrapper = p.href ? "a" : "div";
  return (
    <Wrapper
      {...(p.href ? { href: p.href, target: "_blank", rel: "noreferrer" } : {})}
      className="group grid items-center gap-8 lg:grid-cols-2 lg:gap-12"
    >
      <div className={`${pane} relative p-3 ${flip ? "lg:order-2" : ""}`}>
        <Corners />

        {/* Browser chrome, so a screenshot reads as a shipped site. */}
        <figure className="overflow-hidden rounded-2xl border border-black/[0.06] bg-white">
          <div className="flex items-center gap-2 border-b border-black/[0.06] bg-neutral-50/80 px-3 py-2.5">
            <span className="flex gap-1.5">
              <i className="h-2 w-2 rounded-full bg-black/10" />
              <i className="h-2 w-2 rounded-full bg-black/10" />
              <i className="h-2 w-2 rounded-full bg-black/10" />
            </span>
            <span className="ml-1 flex-1 truncate rounded-md bg-white px-2.5 py-1 text-center font-mono text-[10px] text-neutral-400 ring-1 ring-black/[0.05]">
              {p.href ? p.href.replace("https://", "") : p.name.toLowerCase()}
            </span>
          </div>

          <div className="overflow-hidden bg-neutral-50">
            <Image
              src={p.image!}
              alt={`${p.name} screenshot`}
              placeholder="blur"
              sizes="(min-width: 1280px) 560px, (min-width: 1024px) 45vw, (min-width: 640px) 90vw, 100vw"
              className="w-full transition duration-500 group-hover:scale-[1.02]"
            />
          </div>
        </figure>
      </div>

      <div className={flip ? "lg:order-1 lg:pr-4" : "lg:pl-4"}>
        <div className="flex items-center gap-3">
          <h3 className="text-2xl font-medium tracking-tight group-hover:text-neutral-600 lg:text-3xl">
            {p.name}
          </h3>
          <StatusChip status={p.status} />
        </div>

        <p className="mt-4 max-w-md text-[17px] leading-relaxed text-neutral-500">
          {p.blurb}
        </p>

        <div className="mt-6 flex flex-wrap gap-2">
          {p.stack.split(" · ").map((t) => (
            <span
              key={t}
              className="rounded-lg bg-neutral-100 px-2.5 py-1 text-xs text-neutral-600"
            >
              {t}
            </span>
          ))}
        </div>

        {p.href && (
          <p className="mt-7 inline-flex items-center gap-2 border-b border-transparent pb-0.5 font-mono text-xs text-neutral-400 transition group-hover:border-neutral-300 group-hover:text-neutral-800">
            Visit site ↗
          </p>
        )}
      </div>
    </Wrapper>
  );
}

export default function Home() {
  return (
    <main className="relative min-h-screen bg-white text-neutral-900">
      <SmoothScroll />
      <DustBackdrop />

      <div
        aria-hidden
        className="pointer-events-none fixed inset-0"
        style={{
          backgroundImage:
            "linear-gradient(to right, rgba(0,0,0,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(0,0,0,0.06) 1px, transparent 1px)",
          backgroundSize: "72px 72px",
          maskImage:
            "linear-gradient(to bottom, #000 0%, rgba(0,0,0,0.35) 55%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, #000 0%, rgba(0,0,0,0.35) 55%, transparent 100%)",
        }}
      />

      <div className="relative z-10 mx-auto max-w-6xl px-6 pb-28 pt-8 lg:px-10 xl:max-w-7xl">
        <nav className="sticky top-6 z-20 mx-auto flex w-fit items-center gap-1 rounded-2xl border border-black/[0.06] bg-white/70 p-1.5 shadow-[0_10px_30px_-18px_rgba(0,0,0,0.5)] backdrop-blur-xl">
          <a
            href="#work"
            className="rounded-xl px-3 py-2 text-sm text-neutral-500 hover:bg-black/[0.04]"
          >
            Work
          </a>
          <a
            href="#stack"
            className="rounded-xl px-3 py-2 text-sm text-neutral-500 hover:bg-black/[0.04]"
          >
            Stack
          </a>
          <a
            href={profile.links[0].href}
            target="_blank"
            rel="noreferrer"
            className="rounded-xl px-3 py-2 text-sm text-neutral-500 hover:bg-black/[0.04]"
          >
            GitHub
          </a>
          <a
            href={`mailto:${profile.email}`}
            className="rounded-xl bg-neutral-900 px-4 py-2 text-sm font-medium text-white hover:bg-neutral-700"
          >
            Hire me
          </a>
        </nav>

        {/* Hero: statement on the left, hard facts on the right. */}
        <header className="mt-20 grid items-end gap-12 lg:mt-28 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
          <div>
            <Image
              src={profile.avatar}
              alt={profile.name}
              priority
              placeholder="blur"
              sizes="80px"
              className="h-20 w-20 rounded-full border border-black/[0.06] object-cover shadow-[0_10px_30px_-18px_rgba(0,0,0,0.8)]"
            />

            <h1 className="mt-9 text-[2.75rem] font-semibold leading-[1.05] tracking-tight sm:text-6xl lg:text-[3.5rem] xl:text-[4.25rem]">
              Hey, I&apos;m {profile.name}.
              <br />
              <span className="text-neutral-400">{profile.role}</span>
            </h1>

            <p className="mt-7 max-w-xl text-lg leading-relaxed text-neutral-500">
              {profile.tagline} {profile.years} years of production work — based in{" "}
              {profile.location}.
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-3">
              <a
                href={`mailto:${profile.email}`}
                className="rounded-xl bg-neutral-900 px-5 py-3 text-sm font-medium text-white hover:bg-neutral-700"
              >
                Work with me
              </a>
              <a
                href={profile.links[0].href}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl border border-black/[0.07] bg-white/70 px-5 py-3 text-sm font-medium text-neutral-700 backdrop-blur hover:bg-white"
              >
                GitHub
              </a>
            </div>
          </div>

          <div className={`${pane} relative p-3`}>
            <Corners />
            <dl className="rounded-2xl border border-black/[0.06] bg-white p-6">
              <div className="flex items-center gap-2 pb-5 text-sm text-neutral-500">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Open to freelance
              </div>

              {[
                { k: "Now", v: "WatchUp · Omnikit" },
                { k: "Focus", v: "Fullstack · Blockchain" },
                { k: "Chains", v: "Solana · Ethereum · Sui · WAXP" },
                { k: "Based", v: profile.location },
                { k: "Experience", v: `${profile.years} years` },
              ].map((r) => (
                <div
                  key={r.k}
                  className="flex items-baseline justify-between gap-4 border-t border-black/[0.06] py-3"
                >
                  <dt className="font-mono text-xs uppercase tracking-widest text-neutral-400">
                    {r.k}
                  </dt>
                  <dd className="text-right text-sm text-neutral-700">{r.v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </header>

        <Row index="01" title="Selected work" id="work">
          <div className="space-y-20 lg:space-y-28">
            {featured.map((p, i) => (
              <FeaturedRow key={p.name} p={p} flip={i % 2 === 1} />
            ))}
          </div>
        </Row>

        <Row index="02" title="Also built">
          <ul className="grid gap-x-10 sm:grid-cols-2">
            {otherProjects.map((p) => {
              const Wrapper = p.href ? "a" : "div";
              return (
                <li
                  key={p.name}
                  className="border-t border-black/[0.06] first:border-t-0 sm:first:border-t sm:[&:nth-child(2)]:border-t-0"
                >
                  <Wrapper
                    {...(p.href
                      ? { href: p.href, target: "_blank", rel: "noreferrer" }
                      : {})}
                    className={`block py-5 ${p.href ? "group" : ""}`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <h3 className="font-medium tracking-tight group-hover:text-neutral-600">
                        {p.name}
                        {p.href && (
                          <span className="ml-2 text-sm text-neutral-300">↗</span>
                        )}
                      </h3>
                      <StatusChip status={p.status} />
                    </div>
                    <p className="mt-1.5 text-[15px] leading-relaxed text-neutral-500">
                      {p.blurb}
                    </p>
                    <p className="mt-2 font-mono text-xs text-neutral-400">
                      {p.stack}
                    </p>
                  </Wrapper>
                </li>
              );
            })}
          </ul>
        </Row>

        <Row index="03" title="Stack" id="stack">
          <div className="grid gap-x-10 gap-y-8 sm:grid-cols-2 xl:grid-cols-3">
            {skillGroups.map((g) => (
              <div key={g.title} className="border-t border-black/[0.06] pt-5">
                <div className="font-mono text-xs uppercase tracking-widest text-neutral-400">
                  {g.title}
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  {g.items.map((s) => (
                    <span
                      key={s}
                      className="rounded-lg border border-black/[0.06] bg-white/70 px-2.5 py-1 text-sm text-neutral-700 backdrop-blur"
                    >
                      {s}
                    </span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Row>

        {/* Contact: statement left, where to reach me right. */}
        <section className="mt-28 lg:mt-36">
          <div className={`${pane} relative p-3`}>
            <Corners />
            <div className="grid gap-10 rounded-2xl border border-black/[0.06] bg-white px-8 py-12 lg:grid-cols-2 lg:items-center lg:px-12 lg:py-16">
              <div>
                <h2 className="text-3xl font-semibold tracking-tight lg:text-4xl">
                  Let&apos;s build something.
                </h2>
                <p className="mt-4 max-w-sm text-neutral-500">
                  A few projects at a time, done properly. Tell me what you have in
                  mind.
                </p>
                <a
                  href={`mailto:${profile.email}`}
                  className="mt-8 inline-block rounded-xl bg-neutral-900 px-6 py-3 text-sm font-medium text-white hover:bg-neutral-700"
                >
                  {profile.email}
                </a>
              </div>

              <dl className="text-sm">
                {[
                  { k: "Email", v: profile.email, href: `mailto:${profile.email}` },
                  {
                    k: "Work email",
                    v: profile.altEmail,
                    href: `mailto:${profile.altEmail}`,
                  },
                  { k: "Telegram", v: "@dev_tomiwa", href: "https://t.me/dev_tomiwa" },
                  {
                    k: "GitHub",
                    v: "tomurashigaraki22",
                    href: profile.links[0].href,
                  },
                  { k: "WhatsApp", v: profile.phone, href: profile.links[2].href },
                ].map((r) => (
                  <div
                    key={r.k}
                    className="flex items-baseline justify-between gap-4 border-b border-black/[0.06] py-3 last:border-0"
                  >
                    <dt className="font-mono text-xs uppercase tracking-widest text-neutral-400">
                      {r.k}
                    </dt>
                    <dd>
                      <a
                        href={r.href}
                        target="_blank"
                        rel="noreferrer"
                        className="text-neutral-700 hover:text-neutral-900"
                      >
                        {r.v}
                      </a>
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
