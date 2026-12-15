import Image from "next/image";
import Link from "next/link";
import { FEATURE_MORE, type Feature } from "@/content/features";
import { SITE } from "@/content/site";
import { Cards, PageEnd } from "./PageParts";
import { Phone } from "./Phone";

const heading = "font-serif font-bold tracking-tight";
const eyebrow = "text-xs font-semibold uppercase tracking-[0.18em] text-accent";

function Arrow() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden className="transition-transform group-hover:translate-x-1">
      <path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

// A public page for one feature: what it shows, how to use it, questions, and links to the other features.
export default function FeaturePage({ feature: f }: { feature: Feature }) {
  const more = FEATURE_MORE[f.slug];
  return (
    <div className="overflow-x-clip">

      <section className="mx-auto grid max-w-[1280px] items-center gap-12 px-6 pb-16 pt-14 md:px-12 lg:grid-cols-[1.05fr_1fr]">
        <div>
          <p className={eyebrow}>{f.eyebrow}</p>
          <h1 className={`${heading} mt-4 text-4xl md:text-6xl`}>{f.title}</h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink/75">{f.intro}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={f.app} className="btn group inline-flex items-center gap-2 px-6 py-3 shadow-[0_10px_40px_-14px_var(--accent)]">
              {f.cta}<Arrow />
            </Link>
            <Link href="/register" className="btn-ghost inline-flex items-center px-6 py-3">Get started</Link>
          </div>
          <p className="mt-4 text-sm text-muted">Analysis only. No buy or sell calls, and it never places orders.</p>
        </div>
        <div className="relative">
          <div aria-hidden className="animate-glow absolute inset-12 rounded-full bg-bull/20 blur-3xl" />
          {f.wide ? (
            <Image
              src={f.image} alt={f.alt} width={1440} height={900} preload sizes="(min-width: 1024px) 50vw, 100vw"
              className="relative rounded-2xl border border-white/10 shadow-[0_40px_80px_-30px_black]"
            />
          ) : (
            <div className="animate-float relative mx-auto w-[285px]"><Phone src={f.image} alt={f.alt} className="w-full" preload sizes="265px" /></div>
          )}
        </div>
      </section>

      <section className="border-y border-line bg-panel/60">
        <div className="mx-auto max-w-[1280px] px-6 py-16 md:px-12">
          <h2 className={`${heading} text-3xl md:text-4xl`}>What you see</h2>
          <dl className="mt-8 grid gap-4 md:grid-cols-2">
            {f.points.map(([title, text]) => (
              <div key={title} className="card p-6">
                <dt className="text-lg font-semibold">{title}</dt>
                <dd className="mt-2 leading-relaxed text-ink/70">{text}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-6 py-16 md:px-12">
        <h2 className={`${heading} text-3xl md:text-4xl`}>How to use it</h2>
        <ol className="mt-8 grid gap-6 md:grid-cols-3">
          {f.steps.map(([title, text], i) => (
            <li key={title} className="border-t border-white/10 pt-5">
              <span className="font-mono text-sm text-accent">0{i + 1}</span>
              <p className="mt-2 text-lg font-semibold">{title}</p>
              <p className="mt-2 leading-relaxed text-ink/70">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <Cards title="Who it is for" items={more.audience} columns={more.audience.length === 3 ? 3 : 2} tone="panel" />

      <section className="mx-auto max-w-[1280px] px-6 py-16 md:px-12">
        <h2 className={`${heading} text-3xl md:text-4xl`}>{more.example.title}</h2>
        <p className="mt-3 text-sm text-muted">{more.example.note}</p>
        <ol className="mt-8 space-y-4 border-l border-accent/40 pl-6">
          {more.example.steps.map(([when, text]) => (
            <li key={when} className="relative">
              <span aria-hidden className="absolute -left-[29px] top-1.5 size-2.5 rounded-full bg-accent" />
              <p className="font-mono text-sm text-accent">{when}</p>
              <p className="mt-1 text-lg leading-relaxed text-ink/85">{text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-[1280px] px-6 pb-16 md:px-12">
        <h2 className={`${heading} text-3xl md:text-4xl`}>By hand, or with {SITE.name}</h2>
        <div className="card mt-8 overflow-x-auto p-0">
          <table className="w-full min-w-[640px] text-left">
            <thead className="border-b border-line text-sm text-muted">
              <tr><th className="p-4 font-medium">Task</th><th className="p-4 font-medium">By hand</th><th className="p-4 font-medium text-accent">{SITE.name}</th></tr>
            </thead>
            <tbody>
              {more.byHand.map(([task, manual, here]) => (
                <tr key={task} className="border-b border-line/60 last:border-0">
                  <td className="p-4 font-semibold">{task}</td>
                  <td className="p-4 text-ink/60">{manual}</td>
                  <td className="p-4 text-ink/90">{here}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-6 pb-16 md:px-12">
        <h2 className={`${heading} text-3xl md:text-4xl`}>What it does not do</h2>
        <ul className="mt-6 grid gap-3 md:grid-cols-2">
          {more.limits.map((t) => (
            <li key={t} className="flex gap-3 text-ink/80"><span aria-hidden className="mt-1 text-bear">✕</span>{t}</li>
          ))}
        </ul>
      </section>

      <PageEnd path={`/${f.slug}`} name={f.menu} faq={[...f.faq, ...more.faq]} related={more.related} />
    </div>
  );
}
