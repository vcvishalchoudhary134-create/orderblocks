import Link from "next/link";
import { LogoMark } from "@/components/LogoMark";
import Desk from "@/components/Desk";
import { TradingDay } from "@/components/MoreSections";
import ZoneDiagram from "@/components/ZoneDiagram";
import { SITE, SOCIAL, STOCK_COUNT, siteUrl, SHARE } from "@/content/site";
import { all } from "@/lib/db";
import { getSettings, rupees } from "@/lib/settings";
import PricingSection from "@/components/PricingSection";
import { Check, Cross, Phone } from "@/components/Phone";


const FEATURES = [
  {
    title: "Order block charts",
    eyebrow: "See the zone",
    text: "See where the last strong move began, and how far price is from it now.",
    more: "Every live chart, NIFTY and BANKNIFTY included, opens with the zones already drawn, so you spend your time deciding, not drawing boxes.",
    points: [
      ["Demand and supply zones", "Drawn for you from the last candle before a strong move."],
      ["Fresh and tested", "A zone price has come back to is marked, so you know which ones are untouched."],
      ["Liquidity lines", "Highs and lows price has not taken out yet, where stops tend to sit."],
    ],
    image: "/shots/chart.png",
    alt: "Stock chart with shaded demand and supply zones",
    chips: [["Demand zone", "167.86 – 168.04", "bull"], ["Liquidity below", "167.35", "accent"]],
  },
  {
    title: "Strength board",
    eyebrow: "Find the leaders",
    text: "The strongest stocks on each side, ranked best first.",
    more: "Strength measures how far a stock has moved from the open against a normal day, and how much of that move it has kept.",
    points: [
      ["Top 20 on each side", "The 20 strongest bullish and the 20 strongest bearish stocks."],
      ["Volume at each price", "See where most of today's trading happened behind every stock."],
      ["Top 3 as charts", "The three strongest on each side open as full charts with their zone."],
    ],
    image: "/shots/board.png",
    alt: "Ranked bullish stocks with their charts",
    chips: [["#1 BANKINDIA", "Strength 198", "bull"], ["#2 RBLBANK", "Strength 179", "accent"]],
  },
  {
    title: "Market map",
    eyebrow: "Read the market",
    text: "Read the whole market before you pick a stock.",
    more: "One picture shows whether the day is broad or narrow, and which sectors are carrying it.",
    points: [
      ["Every stock's path", "Each F&O stock's move since the open on one chart."],
      ["Up against down", "How many stocks are up and how many are down, at a glance."],
      ["Sectors", "Which sectors are leading and which are lagging today."],
    ],
    image: "/shots/map.png",
    alt: "Every stock's path since the open, with the sectors",
    chips: [["Sectors", "Leading and lagging", "bull"], ["NIFTY", "On the same chart", "accent"]],
  },
];

const STEPS = [
  [STOCK_COUNT, "F&O stocks scanned", "About every 2 minutes while the market is open."],
  [20, "ranked on each side", "By how far they moved in one direction. Choppy stocks are left out."],
  [3, "strongest shown as charts", "Each with its nearest zone already marked."],
] as const;

const FAQ = [
  ["Is OrderBlocks an order block screener?", `Yes. It is a scanner and screener for ${STOCK_COUNT} NSE F&O stocks: it ranks the strongest stocks on each side, and can show only those at their order block zone.`],
  ["Does it place orders?", "No. It never connects to your trading account. It only shows analysis."],
  ["Does it tell me what to buy?", "No. It ranks stocks by how far they have moved and marks zones by fixed rules. What you do with that is your decision."],
  ["How often do prices update?", "About every 2 minutes while the market is open. Prices can be delayed, so check them with your broker."],
  ["Does it work on a phone?", "Yes, in any browser. There is nothing to install."],
  ["Is the strength score a prediction?", "No. It measures how far a stock has already moved today compared with a normal day, and how little of that move it has given back."],
  ["Can I get a refund?", `On the Pro + Telegram plan, yes: within ${SITE.refundDays} days of your first purchase, without giving a reason. Starter and Pro payments are not refunded, unless you were charged twice or a fault on our side stopped you using the site.`],
];

const heading = "font-serif font-bold tracking-tight";

export const metadata = { alternates: { canonical: "/" }, openGraph: { ...SHARE, url: "/" } };

// Structured data for search and AI answers: who runs the site, the product with its price, and the questions below.
async function structuredData() {
  const settings = await getSettings();
  return [
    { "@context": "https://schema.org", "@type": "Organization", name: SITE.name, url: siteUrl, logo: `${siteUrl}/icon.svg`,
      // sameAs only once a social profile is set in .env: an empty list says nothing.
      ...(Object.values(SOCIAL).some(Boolean) && { sameAs: Object.values(SOCIAL).filter(Boolean) }) },
    { "@context": "https://schema.org", "@type": "WebSite", name: SITE.name, url: siteUrl },
    { "@context": "https://schema.org", "@type": "SoftwareApplication", name: SITE.name, url: siteUrl,
      applicationCategory: "FinanceApplication", operatingSystem: "Web",
      description: `Scans ${STOCK_COUNT} NSE F&O stocks for order block zones and liquidity sweeps. Analysis only, not investment advice.`,
      offers: [
        { "@type": "Offer", name: "Starter, 30 days", price: settings.trial, priceCurrency: "INR" },
        { "@type": "Offer", name: "Pro monthly", price: settings.monthly, priceCurrency: "INR" },
        { "@type": "Offer", name: "Pro yearly", price: settings.yearly, priceCurrency: "INR" },
      ] },
    { "@context": "https://schema.org", "@type": "FAQPage",
      mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
  ];
}

export default async function Home() {
  const reviews = await all<{ name: string; text: string }>(
    "SELECT u.name, r.text FROM reviews r JOIN users u ON u.id = r.user_id WHERE r.approved = 1 ORDER BY r.created_at DESC LIMIT 6",
  );

  const schema = await structuredData();
  const { trial } = await getSettings();
  return (
    <div className="overflow-x-clip">
      {/* One object with @context at the top and the items in @graph: a bare list made scripts that read the page's
          structured data (browser extensions among them) fail on ["@context"]. */}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify({
        "@context": "https://schema.org",
        "@graph": schema.map((item) => Object.fromEntries(Object.entries(item).filter(([key]) => key !== "@context"))),
      }).replace(/</g, "\\u003c") }} />
      <section className="studio relative overflow-hidden">
        <Desk name={SITE.name} />
        <div className="relative z-10 mx-auto max-w-[1560px] px-6 md:px-12 pb-20 pt-14 text-center">
          <p className="absolute inset-x-0 -top-5 flex items-center justify-center gap-2 text-lg text-ink/90">
            <LogoMark size={22} /> <span className="font-semibold">{SITE.name}</span> <span className="font-light">Scanner</span>
          </p>
          <div className="mx-auto grid max-w-[1180px] items-center gap-8 md:grid-cols-[1.15fr_1fr] md:gap-14 md:text-left">
          <h1 className="font-serif text-5xl font-bold leading-[1.02] tracking-tight md:text-6xl lg:text-[5.25rem]">
            <span className="md:whitespace-nowrap">Every F&amp;O stock,</span>
            <br />
            <span className="relative inline-block italic text-accent">
              ranked
              <svg aria-hidden viewBox="0 0 200 12" preserveAspectRatio="none" className="absolute -bottom-1 left-0 h-3 w-full md:-bottom-2">
                <path d="M2 9C50 3 140 2 198 7" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
              </svg>
            </span>{" "}
            for you
          </h1>
          <div className="text-center md:text-left">
            <p className="flex items-center justify-center gap-2 text-xs font-semibold uppercase tracking-[0.18em] text-accent md:justify-start">
              <span className="relative flex size-2">
                <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-60 motion-reduce:hidden" />
                <span className="relative inline-flex size-2 rounded-full bg-accent" />
              </span>
              Updated every 2 minutes
            </p>
            <p className="mt-4 text-pretty text-lg leading-relaxed text-ink/80 md:text-xl">
              <b className="font-semibold text-ink">{STOCK_COUNT} F&amp;O stocks</b> scanned, the strongest{" "}
              <span className="font-medium text-bull">buyers</span> and{" "}
              <span className="font-medium text-bear">sellers</span> ranked, and the order block zones drawn on every chart.
            </p>
            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              <Link href="/register" className="btn group inline-flex items-center justify-center gap-2 py-3.5 text-lg shadow-[0_10px_40px_-12px_var(--accent)]">
                Get started
                <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden className="transition-transform group-hover:translate-x-1"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </Link>
              <a href="#how" className="btn-ghost inline-flex items-center justify-center gap-2 py-3.5 text-lg">
                <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
                See how it works
              </a>
            </div>
            <dl className="mt-8 flex justify-center gap-10 md:justify-start">
              {[[String(STOCK_COUNT), "F&O stocks"], ["2 min", "refresh"], [rupees(trial), "30-day Starter"]].map(([v, l]) => (
                <div key={l} className="flex flex-col-reverse">
                  <dt className="mt-1 text-xs text-muted">{l}</dt>
                  <dd className="font-serif text-2xl font-semibold text-ink md:text-3xl">{v}</dd>
                </div>
              ))}
            </dl>
          </div>
          </div>
        </div>
      </section>

      <section id="features" className="mx-auto max-w-[1280px] space-y-28 px-6 md:px-12 py-16">
        {FEATURES.map((f, i) => (
          <div key={f.title} id={f.title.toLowerCase().replaceAll(" ", "-")} className="reveal grid scroll-mt-24 items-center gap-12 md:grid-cols-2">
            <div className={`relative ${i % 2 ? "md:order-2" : ""}`}>
              <div aria-hidden className={`animate-glow absolute inset-16 rounded-full blur-3xl ${i === 2 ? "bg-bear/15" : "bg-bull/20"}`} />
              <div className="animate-float relative mx-auto w-[285px]" style={{ animationDelay: `${-i * 2}s` }}>
                <Phone src={f.image} alt={f.alt} className="w-full" sizes="265px">
                {/* The button sits inside the phone, over the bottom of its screen */}
                <div className="absolute inset-x-0 bottom-0 flex h-36 items-end justify-center bg-linear-to-b from-transparent via-black/75 to-black pb-8">
                  <Link href="/app" className="btn group inline-flex items-center gap-2 px-5 py-2.5 text-sm shadow-[0_8px_30px_-10px_var(--accent)]">
                    Open the scanner
                    <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden className="transition-transform group-hover:translate-x-1"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </Link>
                </div>
                </Phone>
                {f.chips.map(([label, value, tone], c) => (
                  <div
                    key={label}
                    aria-hidden
                    className={`animate-bob absolute rounded-2xl bg-[#0b0f11]/90 px-4 py-2.5 shadow-[0_20px_40px_-15px_black] ring-1 ring-white/10 max-sm:hidden ${c ? "-right-28 bottom-24" : "-left-28 top-20"}`}
                    style={{ animationDelay: `${c * 1.5}s` }}
                  >
                    <p className="text-xs text-muted">{label}</p>
                    <p className={`font-mono text-sm font-semibold ${tone === "bull" ? "text-bull" : "text-accent"}`}>{value}</p>
                  </div>
                ))}
              </div>
            </div>
            <div>
              <p className="flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.18em] text-accent">
                <span className="font-mono text-sm">0{i + 1}</span>
                <span aria-hidden className="h-px w-8 bg-accent/60" />
                {f.eyebrow}
              </p>
              <h2 className={`${heading} mt-4 text-4xl md:text-6xl`}>{f.title}</h2>
              <p className="mt-5 text-xl text-ink">{f.text}</p>
              <p className="mt-3 text-lg leading-relaxed text-ink/70">{f.more}</p>
              <dl className="mt-8 border-b border-white/10">
                {f.points.map(([title, text]) => (
                  <div key={title} className="grid gap-1 border-t border-white/10 py-4 sm:grid-cols-[13rem_1fr] sm:gap-6">
                    <dt className="font-semibold text-ink">{title}</dt>
                    <dd className="text-[15px] leading-relaxed text-ink/65">{text}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        ))}
      </section>

      <section className="mx-auto max-w-[1280px] px-6 py-20 md:px-12">
        <div className="relative grid items-center gap-6 md:grid-cols-[1fr_200px_1fr] md:gap-0">
          {/* Fog behind the middle: grey on the manual side, lime on ours */}
          <div aria-hidden className="pointer-events-none absolute inset-y-0 left-[15%] right-1/2 rounded-full bg-white/[0.04] blur-3xl" />
          <div aria-hidden className="animate-glow pointer-events-none absolute inset-y-[10%] left-1/2 right-[15%] rounded-full bg-accent/10 blur-3xl" />

          <div className="card relative p-8">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">The old way</p>
            <h2 className="mt-2 text-2xl font-semibold text-ink/70">Checking charts by hand</h2>
            <ul className="mt-6 space-y-4 text-ink/60">
              {[`${STOCK_COUNT} charts to open, one by one`, "Zones drawn by eye, differently each time", "Time lost on choppy stocks"].map((t, i) => (
                <li key={t} className="reveal-item flex items-center gap-3" style={{ animationRange: `entry ${i * 15}% cover ${25 + i * 15}%` }}><Cross />{t}</li>
              ))}
            </ul>
          </div>

          {/* The hub: tangled grey lines come in from the left, clean lime lines go out to the right */}
          <div aria-hidden className="relative flex h-24 items-center justify-center md:h-64">
            <svg viewBox="0 0 200 240" preserveAspectRatio="none" className="absolute inset-0 hidden size-full md:block">
              {[60, 120, 180].map((y, i) => (
                <path key={`in${y}`} d={`M0 ${y} C 40 ${y + (i - 1) * 40}, 50 ${150 - y / 2}, 100 120`} fill="none" stroke="var(--muted)" strokeOpacity="0.45" strokeWidth="1.5" strokeDasharray="3 7" className="animate-dash" style={{ animationDelay: `${-i * 0.4}s` }} />
              ))}
              {[60, 120, 180].map((y, i) => (
                <path key={`out${y}`} d={`M100 120 C 150 120, 160 ${y}, 200 ${y}`} fill="none" stroke="var(--accent)" strokeWidth="2" strokeDasharray="10 10" className="animate-dash" style={{ animationDelay: `${-i * 0.3}s` }} />
              ))}
            </svg>
            <div className="absolute inset-x-1/2 inset-y-0 w-px bg-linear-to-b from-transparent via-accent/60 to-transparent md:hidden" />
            <div className="relative grid size-20 place-items-center">
              <span className="animate-ring absolute inset-0 rounded-full border border-accent/60" />
              <span className="animate-ring absolute inset-0 rounded-full border border-accent/40" style={{ animationDelay: "1.3s" }} />
              <span className="relative grid size-20 place-items-center rounded-full bg-[#0b0f11] shadow-[0_0_50px_-5px_var(--accent)] ring-1 ring-accent/50">
                <LogoMark size={36} />
              </span>
            </div>
          </div>

          <div className="card relative bg-linear-to-br from-accent/10 to-transparent p-8 shadow-[0_30px_80px_-30px_black,0_0_70px_-30px_var(--accent)]">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">With {SITE.name}</p>
            <h2 className="mt-2 text-2xl font-semibold">Everything on one screen</h2>
            <ul className="mt-6 space-y-4">
              {["One screen to read", "Zones drawn by the same rule on every stock", "Choppy stocks left out"].map((t, i) => (
                <li key={t} className="reveal-item flex items-center gap-3" style={{ animationRange: `entry ${i * 15}% cover ${25 + i * 15}%` }}><Check />{t}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="how" className="border-y border-line bg-panel/60">
        <div className="mx-auto grid max-w-[1280px] items-center gap-14 px-6 md:px-12 py-20 lg:grid-cols-2">
          <div>
            <p className="font-mono text-sm text-muted">How it works</p>
            <h2 className={`${heading} mt-2 text-4xl md:text-5xl`}>From {STOCK_COUNT} stocks to a few</h2>
            <ol className="mt-10 space-y-8">
              {STEPS.map(([n, name, text]) => (
                <li key={name} className="grid grid-cols-[8rem_1fr] items-center gap-x-4">
                  <span className="row-span-2 font-serif text-6xl font-medium text-accent">{n}</span>
                  <b className="text-lg">{name}</b>
                  <span className="text-muted">{text}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="card p-6">
            <h3 className="text-lg font-semibold">How a zone is found</h3>
            <div className="mt-4"><ZoneDiagram /></div>
            <Link href="/blog/what-is-an-order-block" className="mt-4 inline-block text-accent underline underline-offset-4">Read: what is an order block?</Link>
          </div>
        </div>
      </section>

      <PricingSection />

      {reviews.length > 0 && (
        <section className="mx-auto max-w-[1280px] px-6 md:px-12 pb-20">
          <h2 className={`${heading} text-4xl md:text-5xl`}>What users say</h2>
          <div className="mt-8 grid gap-5 md:grid-cols-3">
            {reviews.map((r) => (
              <figure key={r.name + r.text} className="card p-6">
                <blockquote className="text-lg">{r.text}</blockquote>
                <figcaption className="mt-4 flex items-center gap-3 text-sm text-muted">
                  <span aria-hidden className="grid size-8 place-items-center rounded-full bg-bull/20 font-bold text-bull">{r.name[0]}</span>{r.name}
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}

      <section className="mx-auto max-w-[1280px] px-6 md:px-12 py-8">
        <h2 className={`${heading} text-center text-4xl md:text-5xl`}>Questions</h2>
        <div className="mt-10 grid gap-4 md:grid-cols-2">
          {FAQ.map(([q, a]) => (
            <details key={q} className="card group rounded-2xl px-5 py-4 open:border-accent/50">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-medium">
                {q}<span aria-hidden className="text-2xl text-muted transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>

      <TradingDay />
    </div>
  );
}
