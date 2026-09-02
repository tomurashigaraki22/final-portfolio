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
  return (
    <>
      <span className={`${dot} left-3 top-3`} />
      <span className={`${dot} right-3 top-3`} />
      <span className={`${dot} bottom-3 left-3`} />
      <span className={`${dot} bottom-3 right-3`} />
    </>
  );
}

function SectionHead({ index, title }: { index: string; title: string }) {
  return (
    <div className="flex items-center gap-4">
      <span className="font-mono text-xs text-neutral-300">{index}</span>
      <h2 className="text-xs uppercase tracking-[0.25em] text-neutral-400">
        {title}
      </h2>
      <span className="h-px flex-1 bg-black/[0.07]" />
    </div>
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

function FeaturedCard({ p }: { p: Project }) {
  const Wrapper = p.href ? "a" : "div";
  return (
    <div className={`${pane} relative p-3`}>
      <Corners />
      <Wrapper
        {...(p.href ? { href: p.href, target: "_blank", rel: "noreferrer" } : {})}
        className="group block rounded-2xl border border-black/[0.06] bg-white p-3"
      >
        <div className="overflow-hidden rounded-xl border border-black/[0.06] bg-neutral-50">
          <Image
            src={p.image!}
            alt={`${p.name} screenshot`}
            width={1916}
            height={955}
            className="w-full transition duration-500 group-hover:scale-[1.015]"
          />
        </div>

        <div className="px-4 pb-3 pt-5">
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-xl font-medium tracking-tight group-hover:text-neutral-600">
              {p.name}
              {p.href && (
                <span className="ml-2 text-sm text-neutral-300 group-hover:text-neutral-500">
                  ↗
                </span>
              )}
            </h3>
            <StatusChip status={p.status} />
          </div>
          <p className="mt-3 leading-relaxed text-neutral-500">{p.blurb}</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {p.stack.split(" · ").map((t) => (
              <span
                key={t}
                className="rounded-lg bg-neutral-100 px-2.5 py-1 text-xs text-neutral-600"
              >
                {t}
              </span>
            ))}
          </div>
        </div>
      </Wrapper>
    </div>
  );
}

export default function Home() {
  return (
    <main className="relative min-h-screen bg-white text-neutral-900">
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

      <SmoothScroll />
      <DustBackdrop />

      <div className="relative z-10 mx-auto max-w-3xl px-6 pb-28 pt-8">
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

        <header className="mt-24">
          <Image
            src={profile.avatar}
            alt={profile.name}
            width={1080}
            height={804}
            priority
            className="h-20 w-20 rounded-full border border-black/[0.06] object-cover shadow-[0_10px_30px_-18px_rgba(0,0,0,0.8)]"
          />

          <h1 className="mt-9 text-4xl font-semibold leading-[1.15] tracking-tight sm:text-5xl">
            Hey, I&apos;m {profile.name}.
            <br />
            {profile.role}
          </h1>

          <p className="mt-6 max-w-xl text-lg leading-relaxed text-neutral-500">
            {profile.tagline} {profile.years} years of production work — based in{" "}
            {profile.location}.
          </p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            <a
              href={`mailto:${profile.email}`}
              className="rounded-xl bg-neutral-900 px-5 py-3 text-sm font-medium text-white hover:bg-neutral-700"
            >
              Work with me
            </a>
            <span className="inline-flex items-center gap-2 rounded-xl border border-black/[0.06] bg-white/70 px-4 py-3 text-sm text-neutral-500 backdrop-blur">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Open to freelance
            </span>
          </div>
        </header>

        <section id="work" className="mt-24 scroll-mt-24">
          <SectionHead index="01" title="Selected work" />

          <div className="mt-8 space-y-6">
            {featured.map((p) => (
              <FeaturedCard key={p.name} p={p} />
            ))}
          </div>
        </section>

        <section className="mt-20">
          <SectionHead index="02" title="Also built" />

          <ul className="mt-6 divide-y divide-black/[0.06] border-y border-black/[0.06]">
            {otherProjects.map((p) => {
              const Wrapper = p.href ? "a" : "div";
              return (
                <li key={p.name}>
                  <Wrapper
                    {...(p.href
                      ? { href: p.href, target: "_blank", rel: "noreferrer" }
                      : {})}
                    className={`block py-5 ${p.href ? "group" : ""}`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="font-medium tracking-tight group-hover:text-neutral-600">
                          {p.name}
                          {p.href && (
                            <span className="ml-2 text-sm text-neutral-300">↗</span>
                          )}
                        </h3>
                        <p className="mt-1.5 max-w-lg text-[15px] leading-relaxed text-neutral-500">
                          {p.blurb}
                        </p>
                        <p className="mt-2 text-xs text-neutral-400">{p.stack}</p>
                      </div>
                      <StatusChip status={p.status} />
                    </div>
                  </Wrapper>
                </li>
              );
            })}
          </ul>
        </section>

        <section id="stack" className="mt-20 scroll-mt-24">
          <SectionHead index="03" title="Stack" />
          <dl className="mt-6 divide-y divide-black/[0.06] border-y border-black/[0.06]">
            {skillGroups.map((g) => (
              <div
                key={g.title}
                className="flex flex-col gap-2 py-5 sm:flex-row sm:gap-8"
              >
                <dt className="w-32 shrink-0 text-sm text-neutral-400">{g.title}</dt>
                <dd className="text-neutral-700">{g.items.join(", ")}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="mt-20">
          <div className={`${pane} relative p-3`}>
            <Corners />
            <div className="rounded-2xl border border-black/[0.06] bg-white px-7 py-14 text-center">
              <h2 className="text-3xl font-semibold tracking-tight">
                Let&apos;s build something.
              </h2>
              <p className="mx-auto mt-3 max-w-sm text-neutral-500">
                A few projects at a time, done properly. Tell me what you have in
                mind.
              </p>
              <div className="mt-8 flex flex-wrap justify-center gap-3">
                <a
                  href={`mailto:${profile.email}`}
                  className="rounded-xl bg-neutral-900 px-6 py-3 text-sm font-medium text-white hover:bg-neutral-700"
                >
                  {profile.email}
                </a>
                <a
                  href={profile.links[2].href}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-xl border border-black/[0.07] px-6 py-3 text-sm font-medium text-neutral-700 hover:bg-neutral-50"
                >
                  WhatsApp {profile.phone}
                </a>
              </div>

              <dl className="mx-auto mt-10 max-w-sm space-y-3 text-sm">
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
                  {
                    k: "WhatsApp",
                    v: profile.phone,
                    href: profile.links[2].href,
                  },
                ].map((r) => (
                  <div
                    key={r.k}
                    className="flex items-baseline justify-between gap-4 border-b border-black/[0.05] pb-2 last:border-0"
                  >
                    <dt className="text-neutral-400">{r.k}</dt>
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
