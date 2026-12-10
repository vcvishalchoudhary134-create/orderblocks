import Link from "next/link";
import { SITE, STOCK_COUNT } from "@/content/site";

const eyebrow = "text-xs font-semibold uppercase tracking-[0.18em] text-accent";
const heading = "font-serif font-bold tracking-tight";

const DAY = [
  ["9:00", "Before the open", "Yesterday's zones are already on every chart, so you know the levels before the bell."],
  ["9:15", "Market opens", "Every F&O stock starts moving and the ranking begins to fill in."],
  ["9:45", "Leaders show up", "The strength board and market map show which stocks and sectors are carrying the day."],
  ["Midday", "Price meets a zone", "One tick lists only the stocks sitting at their zone right now."],
  ["15:30", "After the close", "Write your trades in the journal and see the day on your profit calendar."],
] as const;

const FEATURES = [
  ["Order block charts", "Demand and supply zones drawn on every chart, with liquidity lines above and below.", "/order-block-charts"],
  ["Strength board", `The strongest of ${STOCK_COUNT} F&O stocks on each side, ranked best first.`, "/strength-board"],
  ["Market map", "Every stock's path since the open and the sectors leading the day.", "/market-map"],
] as const;

// Where the scanner fits in a trading day. The line fills as the section scrolls into view.
export function TradingDay() {
  return (
    <section className="mx-auto max-w-[1280px] px-6 pb-4 pt-20 md:px-12">
      <p className={eyebrow}>A day with {SITE.name}</p>
      <div className="mt-3 flex flex-wrap items-end justify-between gap-6">
        <h2 className={`${heading} max-w-2xl text-4xl md:text-6xl`}>Your trading day, from open to close</h2>
        <p className="max-w-sm text-lg text-ink/70">Where the scanner fits in, hour by hour. Every decision stays yours.</p>
      </div>
      <ol className="relative mt-14 grid gap-10 md:grid-cols-5 md:gap-6">
        <span aria-hidden className="absolute left-[7px] top-2 h-[calc(100%-1rem)] w-px bg-white/10 md:left-0 md:top-[7px] md:h-px md:w-full" />
        <span aria-hidden className="day-line absolute left-[7px] top-2 h-[calc(100%-1rem)] w-px origin-top bg-accent md:left-0 md:top-[7px] md:h-px md:w-full md:origin-left" />
        {DAY.map(([time, title, text], i) => (
          <li key={time} className="reveal-item relative pl-8 md:pl-0 md:pt-10" style={{ animationRange: `entry ${i * 8}% cover ${30 + i * 8}%` }}>
            <span aria-hidden className="absolute left-0 top-0 grid size-[15px] place-items-center rounded-full bg-page ring-2 ring-accent">
              <span className="size-[5px] rounded-full bg-accent" />
            </span>
            <p className="font-mono text-sm text-accent">{time}</p>
            <h3 className="mt-2 text-lg font-semibold">{title}</h3>
            <p className="mt-2 text-[15px] leading-relaxed text-ink/65">{text}</p>
          </li>
        ))}
      </ol>
    </section>
  );
}

// The three main tools, as a short editorial list with links back to the home page.
export function FeatureStrip() {
  return (
    <section className="mx-auto max-w-[1280px] px-6 pt-20 md:px-12">
      <p className={eyebrow}>What you get</p>
      <h2 className={`${heading} mt-3 max-w-2xl text-4xl md:text-5xl`}>Three tools, one screen</h2>
      <ol className="mt-10 grid border-t border-white/10 md:grid-cols-3">
        {FEATURES.map(([title, text, href], i) => (
          <li key={title} className="reveal-item border-b border-white/10 py-8 md:border-b-0 md:pr-10 md:[&:not(:first-child)]:border-l md:[&:not(:first-child)]:pl-10" style={{ animationRange: `entry ${i * 10}% cover ${30 + i * 10}%` }}>
            <p className="font-mono text-sm text-accent">0{i + 1}</p>
            <h3 className="mt-3 text-2xl font-semibold">{title}</h3>
            <p className="mt-3 leading-relaxed text-ink/65">{text}</p>
            <Link href={href} className="group mt-5 inline-flex items-center gap-2 font-semibold text-accent">
              See it
              <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden className="transition-transform group-hover:translate-x-1"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </Link>
          </li>
        ))}
      </ol>
    </section>
  );
}

// Added to the end of the inner pages so each one leads back into the product.
export default function MoreSections() {
  return (
    <>
      <FeatureStrip />
      <TradingDay />
    </>
  );
}
