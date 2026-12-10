import Image from "next/image";
import Link from "next/link";
import { FEATURE_PAGES, type Feature } from "@/content/features";
import { siteUrl } from "@/content/site";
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
  const others = FEATURE_PAGES.filter((o) => o.slug !== f.slug);
  // Lets Google show the questions as a FAQ in search results.
  const faqData = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    url: `${siteUrl}/${f.slug}`,
    mainEntity: f.faq.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
  };
  return (
    <div className="overflow-x-clip">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqData).replace(/</g, "\\u003c") }} />

      <section className="mx-auto grid max-w-[1280px] items-center gap-12 px-6 pb-16 pt-14 md:px-12 lg:grid-cols-[1.05fr_1fr]">
        <div>
          <p className={eyebrow}>{f.eyebrow}</p>
          <h1 className={`${heading} mt-4 text-4xl md:text-6xl`}>{f.title}</h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-ink/75">{f.intro}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={f.app} className="btn group inline-flex items-center gap-2 px-6 py-3 shadow-[0_10px_40px_-14px_var(--accent)]">
              {f.cta}<Arrow />
            </Link>
            <Link href="/register" className="btn-ghost inline-flex items-center px-6 py-3">Create free account</Link>
          </div>
          <p className="mt-4 text-sm text-muted">Analysis only. No buy or sell calls, and it never places orders.</p>
        </div>
        <div className="relative">
          <div aria-hidden className="animate-glow absolute inset-12 rounded-full bg-bull/20 blur-3xl" />
          {f.wide ? (
            <Image
              src={f.image} alt={f.alt} width={1440} height={900} priority
              className="relative rounded-2xl border border-white/10 shadow-[0_40px_80px_-30px_black]"
            />
          ) : (
            <div className="animate-float relative mx-auto w-[285px]"><Phone src={f.image} alt={f.alt} className="w-full" priority /></div>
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

      <section className="mx-auto max-w-[1280px] px-6 pb-16 md:px-12">
        <h2 className={`${heading} text-3xl md:text-4xl`}>Questions</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {f.faq.map(([q, a]) => (
            <details key={q} className="card group rounded-2xl px-5 py-4 open:border-accent/50">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-medium">
                {q}<span aria-hidden className="text-2xl text-muted transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-6 pb-20 md:px-12">
        <h2 className={`${heading} text-3xl md:text-4xl`}>More in OrderBlocks</h2>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[...others.map((o) => [o.menu, o.intro, `/${o.slug}`]), ["How a zone is found", "The exact rules behind every order block zone and ranking.", "/how-it-works"]].map(([name, text, href]) => (
            <Link key={href} href={href} className="card group block p-6 transition-colors hover:border-accent/50">
              <p className="flex items-center justify-between font-semibold">{name}<span className="text-accent"><Arrow /></span></p>
              <p className="mt-2 line-clamp-2 text-sm text-muted">{text}</p>
            </Link>
          ))}
        </div>
        <div className="card mt-10 flex flex-wrap items-center justify-between gap-6 p-8">
          <div>
            <p className={`${heading} text-2xl md:text-3xl`}>Start with a free account</p>
            <p className="mt-2 text-muted">No card needed. Pay by UPI only if you upgrade, and it never renews by itself.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link href="/register" className="btn group inline-flex items-center gap-2 px-6 py-3">Create free account<Arrow /></Link>
            <Link href="/pricing" className="btn-ghost inline-flex items-center px-6 py-3">See pricing</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
