import Link from "next/link";
import { linkInfo, type LinkHref } from "@/content/links";
import { SITE, siteUrl } from "@/content/site";

// The sections every public page ends with. PageEnd makes them one call, and its props are required,
// so a page cannot leave out its questions or its links to the rest of the site.

const heading = "font-serif font-bold tracking-tight";
export type Qa = readonly [question: string, answer: string];

function Arrow() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden className="transition-transform group-hover:translate-x-1">
      <path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

const json = (data: object) => <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;

// Questions, with FAQ data so Google can show them in search results.
export function Faq({ items, path, title = "Questions" }: { items: readonly Qa[]; path: string; title?: string }) {
  return (
    <section className="mx-auto max-w-[1280px] px-6 pb-16 md:px-12">
      {json({
        "@context": "https://schema.org",
        "@type": "FAQPage",
        url: `${siteUrl}${path}`,
        mainEntity: items.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })),
      })}
      <h2 className={`${heading} text-3xl md:text-4xl`}>{title}</h2>
      <div className="mt-8 grid gap-4 md:grid-cols-2">
        {items.map(([q, a]) => (
          <details key={q} className="card group rounded-2xl px-5 py-4 open:border-accent/50">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-medium">
              {q}<span aria-hidden className="text-2xl text-muted transition-transform group-open:rotate-45">+</span>
            </summary>
            <p className="mt-3 text-muted">{a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}

// Cards linking to other pages on the site.
export function Related({ links, title = "Keep reading" }: { links: readonly LinkHref[]; title?: string }) {
  return (
    <section className="mx-auto max-w-[1280px] px-6 pb-16 md:px-12">
      <h2 className={`${heading} text-3xl md:text-4xl`}>{title}</h2>
      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {links.map((href) => [href, ...linkInfo(href)] as const).map(([href, name, text]) => (
          <Link key={href} href={href} className="card group block p-6 transition-colors hover:border-accent/50">
            <p className="flex items-center justify-between font-semibold">{name}<span className="text-accent"><Arrow /></span></p>
            <p className="mt-2 line-clamp-2 text-sm text-muted">{text}</p>
          </Link>
        ))}
      </div>
    </section>
  );
}

export function CtaBand() {
  return (
    <section className="mx-auto max-w-[1280px] px-6 pb-10 md:px-12">
      <div className="card flex flex-wrap items-center justify-between gap-6 p-8">
        <div>
          <p className={`${heading} text-2xl md:text-3xl`}>Start for 30 days</p>
          <p className="mt-2 text-muted">Start with the 30-day Starter, then open every stock with Pro. Pay by UPI, card or netbanking; nothing renews by itself.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/register" className="btn group inline-flex items-center gap-2 px-6 py-3">Get started<Arrow /></Link>
          <Link href="/pricing" className="btn-ghost inline-flex items-center px-6 py-3">See pricing</Link>
        </div>
      </div>
    </section>
  );
}

export function Disclaimer() {
  return (
    <p className="mx-auto max-w-[1280px] px-6 pb-16 text-sm text-muted md:px-12">
      {SITE.name} gives analysis only. It is not registered with SEBI, gives no buy or sell calls and never places orders.
      Zones come from price candles and do not predict what price will do. See the{" "}
      <Link href="/disclaimer" className="underline underline-offset-4">disclaimer</Link>.
    </p>
  );
}

// Search engines read this to show the page's place in the site, e.g. Home › Guides › What is an order block?
export function Breadcrumbs({ trail }: { trail: readonly (readonly [name: string, path: string])[] }) {
  return json({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [["Home", "/"] as const, ...trail].map(([name, path], i) => ({ "@type": "ListItem", position: i + 1, name, item: `${siteUrl}${path}` })),
  });
}

// The required end of every public page: questions, related pages, the call to action and the disclaimer.
export function PageEnd({ path, name, faq, related, trail }: {
  path: string;
  name: string;
  faq: readonly Qa[];
  related: readonly LinkHref[];
  // Pages above this one, when it is not directly under Home.
  trail?: readonly (readonly [string, string])[];
}) {
  return (
    <>
      <Breadcrumbs trail={[...(trail ?? []), [name, path]]} />
      <Faq items={faq} path={path} />
      <Related links={related} />
      <CtaBand />
      <Disclaimer />
    </>
  );
}

// A heading and a grid of titled cards: the common shape for "who it is for", principles, glossary and so on.
export function Cards({ title, intro, items, columns = 2, tone }: {
  title: string;
  intro?: string;
  items: readonly (readonly [string, string])[];
  columns?: 2 | 3;
  tone?: "panel";
}) {
  const inner = (
    <>
      <h2 className={`${heading} text-3xl md:text-4xl`}>{title}</h2>
      {intro && <p className="mt-3 max-w-2xl text-lg text-ink/70">{intro}</p>}
      <dl className={`mt-8 grid gap-4 ${columns === 3 ? "md:grid-cols-3" : "md:grid-cols-2"}`}>
        {items.map(([t, text]) => (
          <div key={t} className="card p-6">
            <dt className="text-lg font-semibold">{t}</dt>
            <dd className="mt-2 leading-relaxed text-ink/70">{text}</dd>
          </div>
        ))}
      </dl>
    </>
  );
  return tone === "panel"
    ? <section className="border-y border-line bg-panel/60"><div className="mx-auto max-w-[1280px] px-6 py-16 md:px-12">{inner}</div></section>
    : <section className="mx-auto max-w-[1280px] px-6 py-16 md:px-12">{inner}</section>;
}
