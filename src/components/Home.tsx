"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { Row, Scan } from "@/lib/feed";
import { AT_ZONE, distance, distanceLabel, percent, price } from "@/lib/format";
import { closedWait } from "@/lib/poll";
import Feedback from "./Feedback";
import { sectorsOf } from "./Flow";
import { CandleLoader, RotatingQuote } from "./Quotes";
import StockDialog from "./StockDialog";
import TradingRecord from "./TradingRecord";
import { zoneOf } from "./Watchlist";

// The member's start page: the market at a glance, the strongest stocks on each side, sectors, their watchlist,
// and shortcuts into the journal, the kit and the guides. Everything here is real data from the scanner.

// Put together by hand: browsers and the server do not all write "Friday, 1 January" the same way, and a
// difference between them makes React throw error 418 and draw the page again.
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const today = () => {
  const ist = new Date(Date.now() + 19800_000);
  return `${DAYS[ist.getUTCDay()]}, ${ist.getUTCDate()} ${MONTHS[ist.getUTCMonth()]}`;
};

const greeting = () => {
  const h = new Date(Date.now() + 19800_000).getUTCHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

export default function Home({ name, premium, guides }: { name: string; premium: boolean; guides: { slug: string; title: string }[] }) {
  const router = useRouter();
  const [scan, setScan] = useState<(Scan & { watch: string[] }) | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  // While the first scan is on its way: "slow" after a few seconds, "offline" if the server cannot be reached.
  const [wait, setWait] = useState<"loading" | "slow" | "offline">("loading");

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    let loaded = false;
    // Every 30 s while the market is open, at the next open once it is closed, and never while the tab is hidden:
    // it catches up when the tab is shown again. The same as the scanner (Dashboard.tsx).
    const slow = setTimeout(() => !loaded && setWait("slow"), 6000);
    const poll = async () => {
      clearTimeout(timer);
      if (document.hidden) return;
      let pause = 30_000;
      try {
        const res = await fetch("/api/scan");
        if (res.status === 401) return router.push("/login");
        if (res.ok && !stopped) {
          const next: Scan & { watch: string[] } = await res.json();
          if (stopped) return;
          setScan(next);
          loaded = true;
          if (!next.open) pause = closedWait(Date.now());
          if (next.loading || !next.rows.length) pause = 5_000;
        } else if (!loaded && !stopped) setWait("offline");
      } catch {
        if (!loaded && !stopped) setWait("offline");
      }
      // Until the first answer arrives, try again sooner.
      if (!stopped) timer = setTimeout(poll, loaded ? pause : 5_000);
    };
    const back = () => !document.hidden && !stopped && void poll();
    document.addEventListener("visibilitychange", back);
    void poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
      clearTimeout(slow);
      document.removeEventListener("visibilitychange", back);
    };
  }, [router]);

  const stocks = scan?.rows.filter((r) => !r.index) ?? [];
  const top = (side: "bull" | "bear") => stocks.filter((r) => r.side === side).sort((a, b) => b.score - a.score).slice(0, 3);
  const date = today();

  return (
    <main className="pb-20 md:pb-0 md:pl-[64px]">
      <header className="sticky top-0 z-10 flex flex-wrap items-center gap-x-4 gap-y-2 border-b border-white/10 bg-page/50 px-5 py-2 min-h-12 backdrop-blur-xl pr-16 sm:pr-72 lg:pl-8">
        <h1 suppressHydrationWarning className="text-2xl font-bold tracking-tight">{greeting()}, {name.split(" ")[0]}</h1>
        <span suppressHydrationWarning className="text-sm text-muted">{date}</span>
        <span className="ml-auto flex items-center gap-3">
          <Feedback
            className="flex cursor-pointer items-center gap-1.5 rounded-full border border-accent/30 bg-accent/10 px-3 py-1 text-xs font-semibold text-accent transition-colors hover:border-accent/60 hover:bg-accent/15 [&_svg]:size-4"
            text="max-sm:hidden"
          />
          <Clock />
          {!scan && <span className="skeleton h-6 w-28 rounded-full" aria-hidden />}
          {scan && (
            <span className={`flex items-center gap-2 rounded-full px-3 py-1 text-xs font-semibold ${scan.open ? "bg-bull/15 text-bull shadow-[0_0_24px_-6px_var(--bull)]" : "bg-white/[0.06] text-muted"}`}>
              <span className="relative flex size-2">
                {scan.open && <span className="absolute inline-flex size-full animate-ping rounded-full bg-bull opacity-75" />}
                <span className={`relative size-2 rounded-full ${scan.open ? "bg-bull" : "bg-muted"}`} />
              </span>
              {scan.open ? "Market open" : "Market closed"}
            </span>
          )}
          {!premium && <Link href="/checkout" className="btn px-5 py-2 text-sm shadow-[0_8px_30px_-10px_var(--accent)]">Go premium</Link>}
        </span>
      </header>
      {scan ? <Ticker rows={stocks} onPick={setPicked} /> : <div className="skeleton h-9 rounded-none border-b border-line" aria-hidden />}

      <div className="grid gap-5 p-5 lg:px-8 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-5">
          <section className="relative overflow-hidden glass rounded-2xl border shadow-[0_30px_80px_-40px_rgba(0,0,0,.9)]">
            <div aria-hidden className="pointer-events-none absolute -left-20 -top-24 size-72 rounded-full bg-bear/15 blur-3xl" />
            <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-bull/15 blur-3xl" />
            {!scan && <Waiting state={wait} />}
            {scan && <div style={{ animation: "rise .6s cubic-bezier(.22,1,.36,1) both" }}>
            <Breadth rows={stocks} open={!!scan?.open} />
            <div className="grid border-t border-line md:grid-cols-2">
              {/* Same sides as the breadth chart above: sellers left, buyers right. */}
              {(["bear", "bull"] as const).map((side) => (
                <div key={side} className={`p-4 ${side === "bull" ? "border-line max-md:border-t md:border-l" : ""}`}>
                  <h2 className={`mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.16em] ${side === "bull" ? "md:justify-end" : ""}`}>
                    <span className={`grid size-7 place-items-center rounded-lg ${side === "bull" ? "bg-bull/15 text-bull" : "bg-bear/15 text-bear"}`}>{side === "bull" ? "↗" : "↘"}</span>
                    Top {side === "bull" ? "bullish" : "bearish"}
                  </h2>
                  <ul className="space-y-2">
                    {top(side).map((r, i) => <li key={r.symbol}><StockCard row={r} rank={i + 1} onPick={setPicked} /></li>)}
                    {scan && !top(side).length && <li className="py-6 text-center text-sm text-muted">No stock is clearly {side === "bull" ? "bullish" : "bearish"} yet.</li>}
                  </ul>
                </div>
              ))}
            </div>
            </div>}
          </section>

        </div>

        <aside className="space-y-4">
          <Link href="/app/journal" className="group block glass rounded-2xl border p-5 hover:border-accent/40">
            <span className="flex items-center gap-3 text-sm text-muted">
              <Badge d="M12 6c-2-2-5-2-8-1v13c3-1 6-1 8 1 2-2 5-2 8-1V5c-3-1-6-1-8 1zm0 0v13" tone="amber" />
              Trading journal
              <span className="ml-auto transition-transform group-hover:translate-x-1">→</span>
            </span>
            <span className="mt-4 block text-lg font-semibold">Log your trades</span>
            <span className="mt-1 block text-sm text-muted">Your P&amp;L, win rate, equity curve and mistakes, in the Trader Reset Kit.</span>
          </Link>

          <Link href={`/app/guides/${guides[0]?.slug ?? ""}`} className="group flex gap-4 glass rounded-2xl border p-4 hover:border-accent/40">
            <span className="grid h-20 w-28 shrink-0 place-items-center rounded-xl bg-linear-to-br from-bull/30 via-page to-bear/30 font-display text-xs font-bold tracking-widest">ZONES</span>
            <span className="min-w-0">
              <span className="text-[11px] font-bold uppercase tracking-wider text-accent">Start learning</span>
              <span className="mt-0.5 block font-semibold leading-snug">{guides[0]?.title}</span>
              <span className="mt-1 block text-xs text-muted">{guides.length} short guides</span>
            </span>
          </Link>

          <nav aria-label="Shortcuts" className="glass rounded-2xl border p-2">
            {[
              ["Log a trade", "Add it to your journal", "/app/journal", "M12 5v14M5 12h14", "amber"],
              ["Size a position", "Risk calculator", "/app/toolkit", "M4 4h16v16H4zM8 8h8M8 12h2M12 12h2M16 12h0M8 16h2M12 16h2", "green"],
              ["Browse guides", "Order blocks and liquidity", "/app/guides", "M8 5l11 7-11 7z", "blue"],
              ["Your account", "Plan, Telegram and review", "/app/account", "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6", "pink"],
            ].map(([title, text, href, d, tone]) => (
              <Link key={title} href={href} className="flex items-center gap-3 rounded-xl p-3 hover:bg-line/50">
                <Badge d={d} tone={tone} />
                <span>
                  <span className="block text-sm font-semibold">{title}</span>
                  <span className="block text-xs text-muted">{text}</span>
                </span>
              </Link>
            ))}
          </nav>

          <section>
            <Heading title="Your watchlist" link={["Open scanner", "/app"]} />
            {scan ? <Watch rows={scan.rows} watch={scan.watch} onPick={setPicked} /> : (
              <div className="space-y-2" aria-hidden>{[0, 1, 2].map((k) => <div key={k} className="skeleton h-14 rounded-2xl" />)}</div>
            )}
          </section>
        </aside>

        {/* Full width under the hero and the side column: sectors beside your own trading record. */}
        <div className="grid gap-5 xl:col-span-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <section className="min-w-0">
            <Heading title="Sectors now" link={["Open scanner", "/app"]} />
            <Sectors rows={stocks} />
          </section>
          <section className="min-w-0">
            <Heading title="Your trading" link={["Open journal", "/app/journal"]} />
            <TradingRecord />
          </section>
        </div>
      </div>
      {picked && <StockDialog key={picked} symbol={picked} version={scan} open={scan?.open} onClose={() => setPicked(null)} />}
    </main>
  );
}

// The hero while the first scan loads: candles, what is happening, and a quote to read meanwhile.
function Waiting({ state }: { state: "loading" | "slow" | "offline" }) {
  const line = {
    loading: "Loading live market data…",
    slow: "Still loading. The scanner is reading 200+ stocks, this can take a few seconds.",
    offline: "Could not reach the server. Trying again every few seconds…",
  }[state];
  return (
    <div className="relative grid min-h-[26rem] place-items-center p-8 text-center" aria-busy="true">
      <div className="max-w-xl">
        <CandleLoader className="mx-auto" />
        <p className={`mt-4 text-sm ${state === "offline" ? "text-bear" : "text-muted"}`}>{line}</p>
        <RotatingQuote className="mt-8" />
      </div>
    </div>
  );
}

const TONES: Record<string, string> = {
  amber: "bg-amber-400/15 text-amber-300",
  green: "bg-bull/15 text-bull",
  blue: "bg-sky-400/15 text-sky-300",
  pink: "bg-pink-400/15 text-pink-300",
};

function Badge({ d, tone }: { d: string; tone: string }) {
  return (
    <span className={`grid size-9 shrink-0 place-items-center rounded-xl ${TONES[tone]}`}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={d} /></svg>
    </span>
  );
}

function Heading({ title, link: [label, href] }: { title: string; link: [string, string] }) {
  return (
    <div className="mb-3 flex items-center justify-between">
      <h2 className="text-lg font-semibold">{title}</h2>
      <Link href={href} className="text-sm text-muted hover:text-ink">{label} →</Link>
    </div>
  );
}

// How many stocks sit at each % move from the open: sellers' side red, buyers' side green, like a depth chart.
// Points glow, and the curve glides to its new shape on each update.
function Breadth({ rows, open }: { rows: Row[]; open: boolean }) {
  const BINS = 24;
  const limit = 3;
  const counts = Array(BINS).fill(0) as number[];
  for (const r of rows) counts[Math.min(BINS - 1, Math.max(0, Math.floor(((r.fromOpen + limit) / (2 * limit)) * BINS)))]++;
  const most = Math.max(1, ...counts);
  const up = rows.filter((r) => r.fromOpen > 0).length;
  const down = rows.length - up;
  const W = 600;
  const H = 140;
  const base = H - 8;
  const x = (i: number) => 10 + (i / (BINS - 1)) * (W - 20);
  const y = (n: number) => base - (n / most) * (H - 30);
  const half = BINS / 2;
  // A smooth line through the points (midpoint quadratic curves).
  const smooth = (from: number, to: number) => {
    const pts = counts.slice(from, to).map((n, i) => [x(from + i), y(n)]);
    return pts.map(([px, py], i) => {
      if (!i) return `M${px} ${py}`;
      const [qx, qy] = pts[i - 1];
      return `Q${qx} ${qy} ${(qx + px) / 2} ${(qy + py) / 2}${i === pts.length - 1 ? `T${px} ${py}` : ""}`;
    }).join("");
  };
  const glide = { transition: "d .8s cubic-bezier(.22,1,.36,1)" };
  const peak = (side: "bear" | "bull") => {
    const range = side === "bear" ? [0, half] : [half, BINS];
    const slice = counts.slice(range[0], range[1]);
    return range[0] + slice.indexOf(Math.max(...slice));
  };
  return (
    <div className="relative px-5 pb-3 pt-4">
      <div className="relative flex items-center justify-between text-xs">
        <span className="flex items-baseline gap-2 font-bold uppercase tracking-[0.16em] text-bear">
          Bearish <Num value={down} className="font-mono text-2xl [text-shadow:0_0_18px_var(--bear)]" />
        </span>
        <span className="flex items-center gap-2 font-semibold uppercase tracking-[0.16em] text-muted">
          {open && <span className="relative flex size-1.5"><span className="absolute inline-flex size-full animate-ping rounded-full bg-bull" /><span className="relative size-1.5 rounded-full bg-bull" /></span>}
          Market breadth
        </span>
        <span className="flex items-baseline gap-2 font-bold uppercase tracking-[0.16em] text-bull">
          <Num value={up} className="font-mono text-2xl [text-shadow:0_0_18px_var(--bull)]" /> Bullish
        </span>
      </div>
      <div className="relative mt-2">
      <svg viewBox={`0 0 ${W} ${H}`} className="relative mt-2 h-40 w-full" preserveAspectRatio="none" aria-label={`${up} stocks up, ${down} down`} role="img">
        <defs>
          <linearGradient id="gb" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--color-bear)" stopOpacity=".5" /><stop offset="1" stopColor="var(--color-bear)" stopOpacity="0" /></linearGradient>
          <linearGradient id="gg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--color-bull)" stopOpacity=".5" /><stop offset="1" stopColor="var(--color-bull)" stopOpacity="0" /></linearGradient>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        </defs>
        {counts.map((_, i) => i % 2 === 0 && <line key={i} x1={x(i)} x2={x(i)} y1={10} y2={base} className="stroke-line" strokeDasharray="2 4" vectorEffect="non-scaling-stroke" />)}
        {counts.map((n, i) => (
          <rect key={i} x={x(i) - 9} width={18} y={y(n)} height={base - y(n)} rx={2} className={i < half ? "fill-bear" : "fill-bull"} opacity={0.18} style={{ transition: "y .8s, height .8s" }} />
        ))}
        <path d={`${smooth(0, half)}L${x(half - 1)} ${base}L${x(0)} ${base}Z`} fill="url(#gb)" style={glide} />
        <path d={`${smooth(half, BINS)}L${x(BINS - 1)} ${base}L${x(half)} ${base}Z`} fill="url(#gg)" style={glide} />
        <path d={smooth(0, half)} fill="none" className="stroke-bear" strokeWidth={2.5} filter="url(#glow)" vectorEffect="non-scaling-stroke" style={glide} />
        <path d={smooth(half, BINS)} fill="none" className="stroke-bull" strokeWidth={2.5} filter="url(#glow)" vectorEffect="non-scaling-stroke" style={glide} />
        {open && (
          <>
            <path d={smooth(0, half)} pathLength={100} fill="none" strokeWidth={4.5} strokeLinecap="round" filter="url(#glow)" className="animate-travel stroke-bear" />
            <path d={smooth(half, BINS)} pathLength={100} fill="none" strokeWidth={4.5} strokeLinecap="round" filter="url(#glow)" className="animate-travel stroke-bull" />
          </>
        )}
        <line x1={W / 2} x2={W / 2} y1={4} y2={base} className="stroke-ink/40" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />
        <line x1={0} x2={W} y1={base} y2={base} className="stroke-line" vectorEffect="non-scaling-stroke" />
        {(["bear", "bull"] as const).map((side) => {
          const i = peak(side);
          return (
            <g key={side} className={side === "bull" ? "fill-bull" : "fill-bear"} filter="url(#glow)">
              <ellipse cx={x(i)} cy={y(counts[i])} rx={5} ry={5} className={open ? "animate-beat" : ""} opacity={0.5} />
              <ellipse cx={x(i)} cy={y(counts[i])} rx={3} ry={3} />
            </g>
          );
        })}
      </svg>
      {/* Hover a column to see how many stocks moved by that much, and which. */}
      <div className="absolute inset-0 flex px-[0.4%]">
        {counts.map((n, i) => {
          const from = -limit + (i * 2 * limit) / BINS;
          const to = from + (2 * limit) / BINS;
          const names = rows.filter((r) => Math.min(BINS - 1, Math.max(0, Math.floor(((r.fromOpen + limit) / (2 * limit)) * BINS))) === i).sort((a, b) => b.score - a.score);
          return (
            <span key={i} className="group/b relative flex-1 rounded-sm hover:bg-white/[0.06]">
              {n > 0 && (
                <span
                  className={`pointer-events-none absolute inset-x-0 -translate-y-full text-center font-mono text-[9px] leading-none ${i === peak("bear") || i === peak("bull") ? "pb-3 font-bold" : "pb-1.5"} ${i < half ? "text-bear/90" : "text-bull/90"}`}
                  style={{ top: `${(y(n) / H) * 100}%`, transition: "top .8s" }}
                >
                  {Math.round((n / rows.length) * 100)}%
                </span>
              )}
              <span className={`pointer-events-none absolute top-full left-1/2 z-30 mt-1 hidden w-56 -translate-x-1/2 rounded-lg border border-white/10 bg-page/95 p-2 text-[11px] shadow-xl backdrop-blur group-hover/b:block ${i < 3 ? "left-0 translate-x-0" : i > BINS - 4 ? "left-auto right-0 translate-x-0" : ""}`}>
                <span className="flex justify-between font-semibold">
                  <span className={i < half ? "text-bear" : "text-bull"}>{i === 0 ? "≤ " : ""}{percent(i === 0 ? to : from)}{i && i < BINS - 1 ? ` to ${percent(to)}` : i === BINS - 1 ? " +" : ""}</span>
                  <span>{n} stocks</span>
                </span>
                {names.length > 0 && <span className="mt-1 block text-muted">{names.slice(0, 5).map((r) => r.symbol).join(", ")}{names.length > 5 ? ` +${names.length - 5}` : ""}</span>}
              </span>
            </span>
          );
        })}
      </div>
      </div>
      <div className="flex justify-between font-mono text-[10px] text-muted">
        <span>−3%</span><span>−1.5%</span><span>0%</span><span>+1.5%</span><span>+3%</span>
      </div>
      <Stats rows={rows} />
    </div>
  );
}

function Stats({ rows }: { rows: Row[] }) {
  if (!rows.length) return null;
  const sorted = [...rows].sort((a, b) => b.fromOpen - a.fromOpen);
  const up = rows.filter((r) => r.fromOpen > 0).length;
  const average = rows.reduce((sum, r) => sum + r.fromOpen, 0) / rows.length;
  const atZone = rows.filter((r) => {
    const z = zoneOf(r);
    return z && distance(r.price, z) <= AT_ZONE;
  }).length;
  const best = sorted[0];
  const worst = sorted.at(-1)!;
  const items: [string, React.ReactNode, string?][] = [
    ["Avg move", <Num key="a" value={average} format={percent} />, average < 0 ? "text-bear" : "text-bull"],
    ["Adv / Dec", `${up} / ${rows.length - up}`],
    ["At a zone", <Num key="z" value={atZone} />, "text-accent"],
    ["Top gainer", `${best.symbol} ${percent(best.fromOpen)}`, "text-bull"],
    ["Top loser", `${worst.symbol} ${percent(worst.fromOpen)}`, "text-bear"],
  ];
  return (
    <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
      {items.map(([label, value, tone]) => (
        <span key={label} className="rounded-lg bg-white/[0.04] px-3 py-2 ring-1 ring-white/5 ring-inset">
          <span className="block text-[10px] uppercase tracking-[0.14em] text-muted">{label}</span>
          <span className={`block truncate font-mono text-sm font-semibold ${tone ?? "text-ink"}`}>{value}</span>
        </span>
      ))}
    </div>
  );
}

// A number that flashes when it changes.
function Num({ value, className = "", format = String }: { value: number; className?: string; format?: (n: number) => string }) {
  return <span key={value} className={`rounded px-0.5 animate-flash ${className}`}>{format(value)}</span>;
}

function Clock() {
  const [now, setNow] = useState<string>("");
  useEffect(() => {
    const tick = () => setNow(new Date().toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour12: false }));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);
  return <span className="hidden font-mono text-sm tabular-nums text-muted sm:inline" suppressHydrationWarning>{now} IST</span>;
}

// Every stock's move, scrolling past. Biggest movers first; hover to pause.
function Ticker({ rows, onPick }: { rows: Row[]; onPick: (s: string) => void }) {
  if (!rows.length) return <div className="h-9 border-b border-line" />;
  const list = [...rows].sort((a, b) => Math.abs(b.fromOpen) - Math.abs(a.fromOpen)).slice(0, 40);
  const items = (copy: number) =>
    list.map((r) => (
      <button key={`${copy}${r.symbol}`} onClick={() => onPick(r.symbol)} tabIndex={copy ? -1 : 0} className="flex shrink-0 cursor-pointer items-center gap-2 px-4 text-xs hover:text-ink">
        <b>{r.symbol}</b>
        <span className="font-mono text-muted">{price(r.price)}</span>
        <span className={`font-mono ${r.fromOpen < 0 ? "text-bear" : "text-bull"}`}>{r.fromOpen < 0 ? "▼" : "▲"} {percent(r.fromOpen)}</span>
      </button>
    ));
  return (
    <div className="group relative h-9 overflow-hidden border-b border-white/10 bg-white/[0.03] [mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]" aria-label="Biggest movers">
      <div className="flex h-full w-max animate-marquee items-center group-hover:[animation-play-state:paused]">
        {items(0)}
        <span aria-hidden className="flex">{items(1)}</span>
      </div>
    </div>
  );
}

const clock = (i: number) => {
  const m = 9 * 60 + 15 + i * 15;
  return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
};

// The day as 15-minute candles from the stock's path. Green rises, red hangs down. Hover for each one.
function Spark({ path, labels = false }: { path: number[]; labels?: boolean }) {
  const lo = Math.min(...path);
  const hi = Math.max(...path);
  // With labels, leave room above and below for the numbers.
  const pad = labels ? 24 : 4;
  const y = (v: number) => pad + (1 - (v - lo) / (hi - lo || 1)) * (100 - 2 * pad);
  const bars = path.slice(1).map((c, i) => ({ o: path[i], c, i: i + 1 }));
  return (
    <span className={`relative flex w-full items-stretch gap-[2px] ${labels ? "h-24" : "h-16"}`}>
      {lo <= 0 && hi >= 0 && (
        <span className="pointer-events-none absolute inset-x-0 border-t border-dashed border-white/20" style={{ top: `${y(0)}%` }}>
          <span className="absolute -top-2 right-0 font-mono text-[8px] uppercase tracking-wider text-muted/70">open</span>
        </span>
      )}
      {bars.map(({ o, c, i }) => {
        const up = c >= o;
        const top = y(Math.max(o, c));
        return (
          <span key={i} className="group/c relative min-w-[2px] flex-1">
            <span
              className={`absolute inset-x-0 rounded-[1px] transition group-hover/c:brightness-150 ${up ? "bg-bull" : "bg-bear"} ${i === bars.length ? "animate-beat" : ""}`}
              style={{ top: `${top}%`, height: `${Math.max(3, y(Math.min(o, c)) - top)}%` }}
            />
            {labels && (
              // Green candles carry their move above, red ones below (they hang down).
              <span
                className={`pointer-events-none absolute left-1/2 -translate-x-1/2 rotate-180 font-mono text-[7px] leading-none [writing-mode:vertical-rl] ${up ? "text-bull/90" : "text-bear/90"}`}
                style={up ? { bottom: `${100 - top + 2}%` } : { top: `${y(Math.min(o, c)) + 2}%` }}
              >
                {(c - o >= 0 ? "+" : "−") + Math.abs(c - o).toFixed(2)}
              </span>
            )}
            <span className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-1 hidden w-32 -translate-x-1/2 rounded-lg border border-white/10 bg-page/95 p-2 text-[11px] shadow-xl backdrop-blur group-hover/c:block">
              <span className="flex justify-between font-semibold"><span>{clock(i - 1)}–{i === bars.length ? "now" : clock(i)}</span></span>
              <span className="mt-1 grid grid-cols-2 text-muted">
                <span>Open</span><span className="text-right font-mono text-ink">{percent(o)}</span>
                <span>Close</span><span className="text-right font-mono text-ink">{percent(c)}</span>
                <span>Move</span><span className={`text-right font-mono ${up ? "text-bull" : "text-bear"}`}>{percent(c - o)}</span>
              </span>
            </span>
          </span>
        );
      })}
    </span>
  );
}

function StockCard({ row: r, rank, onPick }: { row: Row; rank: number; onPick: (s: string) => void }) {
  const bull = r.side === "bull";
  const zone = zoneOf(r);
  const d = zone ? distance(r.price, zone) : null;
  return (
    <button
      onClick={() => onPick(r.symbol)}
      className={`grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_15rem] items-center gap-3 rounded-xl border p-3 text-left transition-colors ${
        bull
          ? "border-bull/30 bg-linear-to-br from-bull/[0.12] to-transparent hover:border-bull hover:shadow-[0_0_30px_-10px_var(--bull)]"
          : "border-bear/30 bg-linear-to-br from-bear/[0.12] to-transparent hover:border-bear hover:shadow-[0_0_30px_-10px_var(--bear)]"
      }`}
    >
      <span className="min-w-0">
        <span className="flex items-center gap-2">
          <span className={`rounded px-1.5 text-[10px] font-bold leading-4 text-page ${bull ? "bg-bull" : "bg-bear"}`}>{rank}</span>
          <b className="truncate">{r.symbol}</b>
          <Num value={r.fromOpen} format={percent} className={`font-mono text-xs ${bull ? "text-bull" : "text-bear"}`} />
        </span>
        <span className="mt-1 block font-mono text-xs text-muted"><Num value={r.price} format={price} className="text-ink" /> · strength {r.score}</span>
        {zone && (
          <span className={`mt-1 block text-xs ${d !== null && d <= AT_ZONE ? "text-accent" : "text-muted"}`}>
            {zone.side === "demand" ? "Demand" : "Supply"} {price(zone.bottom)}–{price(zone.top)} · {distanceLabel(d!)}
          </span>
        )}
      </span>
      <Spark path={r.path} labels />
    </button>
  );
}

type Sector = ReturnType<typeof sectorsOf>[number];

// Each sector's average path since the open (the mean of its stocks' 15-minute points).
const sectorPath = (s: Sector) => {
  const n = Math.min(...s.stocks.map((r) => r.path.length));
  return Array.from({ length: n }, (_, i) => s.stocks.reduce((sum, r) => sum + r.path[i], 0) / s.stocks.length);
};

function Sectors({ rows }: { rows: Row[] }) {
  const [more, setMore] = useState(false);
  const sectors = sectorsOf(rows);
  const up = sectors.filter((s) => s.average > 0).length;
  const average = rows.length ? rows.reduce((sum, r) => sum + r.fromOpen, 0) / rows.length : 0;
  const middle = sectors.slice(3, -3);
  if (!sectors.length) return <div className="skeleton h-96 rounded-2xl" aria-hidden />;
  return (
    <div className="glass overflow-hidden rounded-2xl border">
      <div className="flex items-center justify-between gap-3 border-b border-white/10 bg-linear-to-r from-bull/10 via-transparent to-bear/10 px-4 py-3 text-xs font-bold uppercase tracking-[0.16em]">
        <span className="text-bull"><span className="font-mono text-lg">{up}</span> sectors up</span>
        <span className="flex h-2.5 flex-1 gap-0.5" aria-hidden>
          {sectors.map((s) => <span key={s.name} className={`flex-1 rounded-[2px] ${s.average < 0 ? "bg-bear/80" : "bg-bull shadow-[0_0_6px_var(--bull)]"}`} />)}
        </span>
        <span className="text-bear">down <span className="font-mono text-lg">{sectors.length - up}</span></span>
      </div>
      <Flow sectors={sectors} average={average} />
      <List title="Strongest" icon="↗" items={sectors.slice(0, 3)} />
      {more && <List title="Others" items={middle} />}
      {middle.length > 0 && (
        <div className="relative my-1 flex justify-center before:absolute before:inset-x-4 before:top-1/2 before:border-t before:border-dashed before:border-white/10">
          <button onClick={() => setMore(!more)} className="relative cursor-pointer rounded-full border border-white/10 bg-page px-4 py-1 text-xs text-muted hover:text-ink">
            {more ? "Fewer sectors ⌃" : `${middle.length} more sectors ⌄`}
          </button>
        </div>
      )}
      <List title="Weakest" icon="↘" items={sectors.slice(-3).reverse()} />
    </div>
  );
}

// Every sector's line through the day. The three strongest and weakest glow and are named on the right.
function Flow({ sectors, average }: { sectors: Sector[]; average: number }) {
  const paths = sectors.map((s) => ({ s, path: sectorPath(s) }));
  const limit = Math.max(0.5, ...paths.flatMap((p) => p.path.map(Math.abs)));
  const steps = Math.max(2, ...paths.map((p) => p.path.length));
  const W = 100;
  const plot = 62;
  const y = (v: number) => 50 - (v / limit) * 44;
  const x = (i: number) => 2 + (i / Math.max(1, steps - 1)) * (plot - 2);
  const d = (path: number[]) => path.map((v, i) => `${i ? "L" : "M"}${x(i)} ${y(v)}`).join("");
  const top = paths.slice(0, 3);
  const bottom = paths.slice(-3);
  const named = [...top, ...bottom];
  // Labels stack in even slots: strongest in the upper part, weakest in the lower part.
  const slot = (i: number) => (i < 3 ? 10 + i * 13 : 61 + (i - 3) * 13);
  return (
    <div className="relative border-b border-white/10 bg-linear-to-b from-transparent via-transparent to-bear/[0.06] px-4 pb-3 pt-3">
      <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.16em]">
        <span className="size-1.5 rounded-full bg-bull shadow-[0_0_8px_var(--bull)]" /> Sector flow
        <span className="font-normal normal-case tracking-normal text-muted">Avg</span>
        <span className={`font-mono normal-case tracking-normal ${average < 0 ? "text-bear" : "text-bull"}`}>{percent(average)}</span>
      </p>
      <div className="relative mt-2 h-52">
        <svg viewBox={`0 0 ${W} 100`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden>
          <defs>
            <filter id="sglow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.2" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
          </defs>
          {[-limit / 2, limit / 2].map((v) => <line key={v} x1={2} x2={plot} y1={y(v)} y2={y(v)} className="stroke-white/10" strokeDasharray="1 2" vectorEffect="non-scaling-stroke" />)}
          <line x1={2} x2={plot} y1={50} y2={50} className="stroke-white/20" vectorEffect="non-scaling-stroke" />
          {paths.map(({ s, path }) => (
            <path key={s.name} d={d(path)} fill="none" strokeWidth={1} opacity={0.28} vectorEffect="non-scaling-stroke" className={s.average < 0 ? "stroke-bear" : "stroke-bull"} />
          ))}
          {named.map(({ s, path }) => (
            <path key={s.name} d={d(path)} fill="none" strokeWidth={2} filter="url(#sglow)" vectorEffect="non-scaling-stroke" className={s.average < 0 ? "stroke-bear" : "stroke-bull"} />
          ))}
          {named.map(({ s, path }, i) => (
            <path key={s.name} d={d(path)} pathLength={100} fill="none" strokeWidth={1.4} strokeLinecap="round" filter="url(#sglow)" className={`animate-travel ${s.average < 0 ? "stroke-bear" : "stroke-bull"}`} style={{ animationDelay: `${i * 0.35}s` }} />
          ))}
          <line x1={plot} x2={plot} y1={4} y2={96} className="stroke-white/30" strokeDasharray="2 3" vectorEffect="non-scaling-stroke" />
          {/* Connectors from each named line's end to its label. */}
          {named.map(({ s, path }, i) => (
            <path key={s.name} d={`M${plot} ${y(path.at(-1)!)}C${plot + 4} ${y(path.at(-1)!)} ${plot + 2} ${slot(i)} ${plot + 6} ${slot(i)}`} fill="none" strokeWidth={1} opacity={0.6} vectorEffect="non-scaling-stroke" className={s.average < 0 ? "stroke-bear" : "stroke-bull"} />
          ))}
        </svg>
        {/* Round dots drawn in HTML so they stay round while the chart stretches. */}
        <span className="absolute size-2.5 -translate-1/2 rounded-full border-2 border-page bg-white shadow-[0_0_10px_white]" style={{ left: `${x(0)}%`, top: "50%" }} />
        {named.map(({ s, path }) => (
          <span
            key={s.name} className={`absolute size-2.5 -translate-1/2 rounded-full border-2 border-page ${s.average < 0 ? "bg-bear shadow-[0_0_10px_var(--bear)]" : "bg-bull shadow-[0_0_10px_var(--bull)]"}`}
            style={{ left: `${plot}%`, top: `${y(path.at(-1)!)}%` }}
          />
        ))}
        {named.map(({ s }, i) => (
          <span
            key={s.name}
            className={`absolute right-0 flex -translate-y-1/2 items-center justify-between gap-2 rounded-md border px-2 py-0.5 text-[11px] ${
              s.average < 0 ? "border-bear/40 bg-bear/15" : "border-bull/40 bg-bull/15"
            }`}
            style={{ top: `${slot(i)}%`, left: `${plot + 6}%` }}
          >
            <span className="truncate font-semibold">{s.name}</span>
            <span className={`font-mono ${s.average < 0 ? "text-bear" : "text-bull"}`}>{percent(s.average)}</span>
          </span>
        ))}
      </div>
    </div>
  );
}

function List({ title, icon, items }: { title: string; icon?: string; items: Sector[] }) {
  return (
    <div className="px-3 py-2">
      <p className={`flex items-center gap-2 px-1 py-1.5 text-[11px] font-bold uppercase tracking-[0.16em] ${icon === "↘" ? "text-bear" : icon ? "text-bull" : "text-muted"}`}>
        {icon && <span>{icon}</span>} <span className="text-muted">{title}</span>
        <span className="h-px flex-1 bg-white/10" />
      </p>
      <ul className="space-y-2">
        {items.map((s) => {
          const bull = s.average >= 0;
          const ups = s.stocks.filter((r) => r.fromOpen > 0).length;
          return (
            <li
              key={s.name}
              className={`grid grid-cols-[minmax(0,1fr)_9rem_5rem] items-center gap-3 rounded-xl border px-3 py-2.5 ${
                bull ? "border-bull/30 bg-linear-to-r from-bull/[0.12] to-transparent" : "border-bear/30 bg-linear-to-r from-bear/[0.12] to-transparent"
              }`}
            >
              <span className="min-w-0">
                <b className="block truncate">{s.name}</b>
                <span className="text-xs text-muted"><span className={bull ? "text-bull" : "text-bear"}>{ups}</span>/{s.stocks.length} up</span>
              </span>
              <Candles stocks={s.stocks} />
              <span className={`rounded-lg border py-1 text-center font-mono text-sm font-semibold ${bull ? "border-bull/40 bg-bull/15 text-bull shadow-[0_0_16px_-6px_var(--bull)]" : "border-bear/40 bg-bear/15 text-bear shadow-[0_0_16px_-6px_var(--bear)]"}`}>
                {percent(s.average)}
              </span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// One small candle per stock: open to now, wick from the day's low to high. Green rises from the
// middle line, red hangs below it. Hover a candle for its numbers.
function Candles({ stocks }: { stocks: Row[] }) {
  const moves = stocks.map((r) => {
    const open = r.price / (1 + r.fromOpen / 100);
    return { r, high: (r.high / open - 1) * 100, low: (r.low / open - 1) * 100 };
  });
  // Scale to the bodies so they read clearly; long wicks are clipped at the edge.
  const most = Math.max(0.2, ...stocks.map((r) => Math.abs(r.fromOpen))) * 1.15;
  // Square-root scale so one big mover doesn't flatten the rest. Exact numbers are in the hover.
  const y = (v: number) => Math.min(99, Math.max(1, 50 - Math.sign(v) * Math.sqrt(Math.abs(v) / most) * 48));
  return (
    <span className="relative flex h-11 items-stretch gap-[2px] before:absolute before:inset-x-0 before:top-1/2 before:border-t before:border-white/15">
      {moves.map(({ r, high, low }) => {
        const up = r.fromOpen >= 0;
        const top = y(Math.max(0, r.fromOpen));
        const body = Math.max(3, y(Math.min(0, r.fromOpen)) - top);
        return (
          <span key={r.symbol} tabIndex={0} className="group relative min-w-[3px] max-w-2.5 flex-1 outline-none">
            <span className={`absolute left-1/2 w-px -translate-x-1/2 ${up ? "bg-bull/70" : "bg-bear/70"}`} style={{ top: `${y(high)}%`, height: `${y(low) - y(high)}%` }} />
            <span
              className={`absolute inset-x-0 rounded-[1px] transition group-hover:brightness-150 ${up ? "bg-bull shadow-[0_0_6px_-1px_var(--bull)]" : "bg-bear shadow-[0_0_6px_-1px_var(--bear)]"}`}
              style={{ top: `${top}%`, height: `${body}%` }}
            />
            <span className="pointer-events-none absolute bottom-full left-1/2 z-30 mb-2 hidden w-40 -translate-x-1/2 rounded-lg border border-white/10 bg-page/95 p-2 text-left text-[11px] font-normal shadow-xl backdrop-blur group-hover:block group-focus:block">
              <span className="flex justify-between font-semibold"><span>{r.symbol}</span><span className={up ? "text-bull" : "text-bear"}>{percent(r.fromOpen)}</span></span>
              <span className="mt-1 grid grid-cols-2 gap-x-2 text-muted">
                <span>Price</span><span className="text-right font-mono text-ink">{r.price.toFixed(2)}</span>
                <span>Day high</span><span className="text-right font-mono text-ink">{r.high.toFixed(2)}</span>
                <span>Day low</span><span className="text-right font-mono text-ink">{r.low.toFixed(2)}</span>
                <span>Bias</span><span className={`text-right ${r.side === "bull" ? "text-bull" : r.side === "bear" ? "text-bear" : "text-ink"}`}>{r.side === "bull" ? "Bullish" : r.side === "bear" ? "Bearish" : "Neutral"}</span>
              </span>
            </span>
          </span>
        );
      })}
    </span>
  );
}

function Watch({ rows, watch, onPick }: { rows: Row[]; watch: string[]; onPick: (s: string) => void }) {
  if (!watch.length)
    return (
      <div className="grid place-items-center rounded-2xl border border-dashed border-line p-10 text-center text-sm text-muted">
        <p>No stocks yet. Open any chart in the scanner and press <b className="text-ink">Watch</b>.</p>
        <Link href="/app" className="btn mt-4 px-5 py-2 text-sm">Open the scanner</Link>
      </div>
    );
  return (
    <ul className="divide-y divide-line glass rounded-2xl border">
      {watch.map((symbol) => {
        const r = rows.find((x) => x.symbol === symbol);
        const zone = r && zoneOf(r);
        const d = r && zone ? distance(r.price, zone) : null;
        return (
          <li key={symbol}>
            <button onClick={() => onPick(symbol)} className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left hover:bg-line/40">
              <span className="min-w-0 flex-1">
                <b>{symbol}</b>
                <span className="block text-xs text-muted">{r?.sector ?? "Premium"}</span>
              </span>
              {r && <span className="w-20 shrink-0"><Spark path={r.path} /></span>}
              <span className="w-24 shrink-0 text-right">
                {r && <span className={`block font-mono text-sm ${r.fromOpen < 0 ? "text-bear" : "text-bull"}`}>{percent(r.fromOpen)}</span>}
                {d !== null && <span className={`text-xs ${d <= AT_ZONE ? "text-accent" : "text-muted"}`}>{distanceLabel(d)}</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
