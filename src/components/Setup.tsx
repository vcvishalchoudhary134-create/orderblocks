"use client";

import type { Detail, Row } from "@/lib/feed";
import { AT_ZONE, distance, distanceLabel, HIGH_RVOL, percent, price, rvolLabel } from "@/lib/format";

export type SetupProps = {
  row: Row;
  rank: number;
  active: string | null;
  onHover: (symbol: string | null) => void;
  onPick: (symbol: string) => void;
  // Called when the pointer rests on this box, to show the quick look.
  onPeek?: (symbol: string | null) => void;
};

const frame = ({ row, active }: SetupProps) =>
  `hud relative w-full cursor-pointer overflow-hidden rounded-[3px] border bg-black/55 text-left transition-colors xl:min-h-0 ${
    row.side === "bull"
      ? "border-bull/25 [--hud:var(--bull)] bg-linear-to-br from-bull/[0.13] to-black/40 hover:border-bull/70 hover:shadow-[0_0_24px_-8px_var(--bull)]"
      : "border-bear/25 [--hud:var(--bear)] bg-linear-to-br from-bear/[0.13] to-black/40 hover:border-bear/70 hover:shadow-[0_0_24px_-8px_var(--bear)]"
  } ${active === row.symbol ? "outline-2 outline-ink" : ""}`;

const events = ({ row, onHover, onPick, onPeek }: SetupProps) => ({
  "data-link": row.symbol,
  onPointerEnter: () => {
    onHover(row.symbol);
    onPeek?.(row.symbol);
  },
  onPointerLeave: () => {
    onHover(null);
    onPeek?.(null);
  },
  onClick: () => onPick(row.symbol),
});

// Relative volume, highlighted when it is high.
const Rvol = ({ r, className = "" }: { r: Row; className?: string }) =>
  r.rvol === null ? null : (
    <span title="Relative volume: today's volume so far against the usual volume by this time" className={`font-mono ${r.rvol >= HIGH_RVOL ? "font-bold text-accent" : "text-muted"} ${className}`}>
      {rvolLabel(r.rvol)}
    </span>
  );

const name = "font-display font-bold [font-stretch:78%]";
const tint = (r: Row) => (r.side === "bull" ? "text-bull" : "text-bear");

// A ranked stock with its volume by price behind it. Brighter bars are the order-block zone,
// and the white line is the current price.
export function Tile(p: SetupProps) {
  const { row: r, rank } = p;
  const bull = r.side === "bull";
  const zone = bull ? r.demand : r.supply;
  const bins = r.profile.length;
  const size = (r.high - r.low) / bins;
  const inZone = (i: number) => !!zone && r.low + i * size < zone.top && r.low + (i + 1) * size > zone.bottom;
  const at = bins - ((r.price - r.low) / (r.high - r.low || 1)) * bins;
  const tag = r.sweep || (zone && distance(r.price, zone) <= AT_ZONE) ? (zone && distance(r.price, zone) <= AT_ZONE ? "At zone" : "Sweep") : null;
  // Size containment: the labels follow the tile's own size. Two rows in the normal flow, so they cannot overlap.
  // Nothing is left out: when the tile is too short for two rows (100% zoom on a laptop) they run on as one line,
  // and when it is narrow the text gets smaller.
  return (
    <button className={`${frame(p)} min-h-12 [container-type:size]`} {...events(p)}>
      <svg viewBox={`0 0 100 ${bins}`} preserveAspectRatio="none" className={`absolute inset-0 h-full w-full ${bull ? "fill-bull" : "fill-bear"}`} aria-hidden>
        {r.profile.map((v, i) => (
          <rect key={i} x={100 - v * 70} y={bins - 1 - i} width={v * 70} height={0.5} opacity={inZone(i) ? 0.95 : 0.3} />
        ))}
        <line x1={72} x2={100} y1={at} y2={at} className="stroke-ink" strokeDasharray="3 2" vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="relative flex h-full flex-col justify-between gap-px px-1.5 py-0.5 text-[10px] leading-tight [text-shadow:0_0_3px_var(--page),0_0_6px_var(--page)] [@container(max-height:31px)]:flex-row [@container(max-height:31px)]:items-center [@container(max-height:31px)]:gap-1 [@container(max-width:118px)]:px-1 [@container(max-width:118px)]:text-[9px]">
        <span className="flex min-w-0 items-baseline gap-x-1 whitespace-nowrap [@container(max-height:31px)]:flex-1">
          <span className={`${name} min-w-0 truncate`}>{r.symbol}</span>
          <span className={`shrink-0 font-mono text-[8.5px] ${tint(r)} [@container(max-width:118px)]:text-[7.5px]`}>{percent(r.fromOpen)}</span>
          <span className="ml-auto shrink-0 rounded-sm bg-page/80 px-1 font-mono text-[9px] [@container(max-width:118px)]:px-0.5 [@container(max-width:118px)]:text-[8px]">{rank}</span>
        </span>
        <span className="flex shrink-0 items-end justify-between gap-1 whitespace-nowrap [@container(max-height:31px)]:items-center">
          {tag ? (
            <span className={`truncate rounded-[2px] px-1 font-mono text-[7px] font-bold uppercase leading-3 tracking-wider [@container(max-width:118px)]:px-0.5 [@container(max-width:118px)]:text-[6.5px] [@container(max-width:118px)]:tracking-normal ${bull ? "bg-bull/20 text-bull" : "bg-bear/20 text-bear"}`}>{tag}</span>
          ) : <span />}
          <Rvol r={r} className="shrink-0 rounded-sm bg-page/80 px-1 text-[8px] leading-3 [@container(max-width:118px)]:px-0.5 [@container(max-width:118px)]:text-[7.5px]" />
        </span>
      </span>
    </button>
  );
}

// One of the three strongest stocks on a side, with its recent candles and levels.
export function TopCard(p: SetupProps & { detail?: Detail }) {
  const { row: r, detail, rank } = p;
  const bull = r.side === "bull";
  const zone = bull ? r.demand : r.supply;
  const a = detail?.analysis;
  const r1 = a?.above[0];
  const s1 = a?.below[0];
  // How far price would fall (or rise) to the far edge of its zone, the usual stop for this setup.
  const risk = zone ? (Math.abs(r.price - (bull ? zone.bottom : zone.top)) / r.price) * 100 : null;
  // Where price sits between support and resistance.
  const at = r1 !== undefined && s1 !== undefined ? Math.min(100, Math.max(0, ((r.price - s1) / (r1 - s1 || 1)) * 100)) : null;
  const facts: [string, string, string?][] = [
    ["S1", s1 !== undefined ? price(s1) : "–", "text-amber-300"],
    ["Zone", zone ? `${price(zone.bottom)}–${price(zone.top)}` : "none", bull ? "text-bull" : "text-bear"],
    ["R1", r1 !== undefined ? price(r1) : "–", "text-amber-300"],
    ["Risk", risk !== null ? `${risk.toFixed(2)}%` : "–"],
    ["RVOL", rvolLabel(r.rvol), r.rvol !== null && r.rvol >= HIGH_RVOL ? "font-bold text-accent" : undefined],
  ];
  return (
    // @container: when the card is narrow every figure stays, in smaller text, instead of being cut off.
    <button className={`${frame(p)} @container flex min-h-36 flex-col px-2 py-1.5`} {...events(p)}>
      <span className="flex w-full items-center gap-2 leading-tight">
        <span className={`shrink-0 whitespace-nowrap rounded-[3px] px-1.5 font-mono text-[10px] font-black tracking-wider text-page ${bull ? "bg-bull shadow-[0_0_14px_var(--bull)]" : "bg-bear shadow-[0_0_14px_var(--bear)]"}`}>
          {bull ? "BULL" : "BEAR"} {rank}
        </span>
        <span className={`${name} min-w-0 truncate text-sm leading-tight`}>{r.symbol}</span>
        <span className={`shrink-0 font-mono text-[11px] ${tint(r)}`}>{percent(r.fromOpen)}</span>
        <span className="ml-auto shrink-0 whitespace-nowrap font-mono text-[9px] @max-[360px]:text-[8px]">
          {zone && <span className={`mr-2 @max-[360px]:mr-1 ${distance(r.price, zone) <= AT_ZONE ? "text-accent" : "text-muted"}`}>{distanceLabel(distance(r.price, zone))}</span>}
          <span className="text-muted">STR</span> <b>{r.score}</b>
        </span>
      </span>
      <span className="relative my-1 block min-h-0 w-full flex-1">{detail && <Candles detail={detail} />}</span>
      {/* Narrow: tighter gaps and smaller text, all five figures kept. The zone column gives way first (minmax). */}
      <span className="grid w-full grid-cols-[auto_minmax(0,1fr)_auto_auto_auto] gap-x-3 whitespace-nowrap text-[9px] leading-tight @max-[360px]:gap-x-1.5 @max-[360px]:text-[8px]">
        {facts.map(([label]) => <span key={label} className="font-mono text-[8px] uppercase tracking-wider text-muted @max-[360px]:text-[7px] @max-[360px]:tracking-normal">{label}</span>)}
        {facts.map(([label, value, tone]) => <span key={label} className={`truncate font-mono ${tone ?? "text-ink"}`}>{value}</span>)}
      </span>
      {at !== null && (
        <span className="relative mt-1 block h-[3px] w-full rounded-full bg-white/10" aria-hidden>
          <span className={`absolute inset-y-0 left-0 rounded-full ${bull ? "bg-bull/60" : "bg-bear/60"}`} style={{ width: `${at}%` }} />
          <span className="absolute top-1/2 size-1.5 -translate-1/2 rounded-full bg-ink shadow-[0_0_6px_white]" style={{ left: `${at}%` }} />
        </span>
      )}
    </button>
  );
}

const LABELS = 58;

function Candles({ detail: { candles, analysis: a } }: { detail: Detail }) {
  const high = Math.max(...candles.map((k) => k.h));
  const low = Math.min(...candles.map((k) => k.l));
  const pad = (high - low) * 0.06 || 1;
  const y = (v: number) => ((high + pad - v) / (high - low + 2 * pad)) * 100;
  const zones = [a.demand, a.supply].filter((z) => z !== null);
  const inside = (v: number) => v > low && v < high;
  // Nearest untouched high and low, plus the price. A label too close to the price is dropped.
  const levels = [a.above[0], a.below[0]].filter((v) => v !== undefined && inside(v) && Math.abs(y(v) - y(a.price)) > 24);
  return (
    <>
      <svg
        viewBox={`0 0 ${candles.length} 100`} preserveAspectRatio="none" aria-hidden
        className="absolute inset-y-0 left-0 h-full" style={{ width: `calc(100% - ${LABELS}px)` }}
      >
        {zones.map((z) => (
          <rect
            key={z.side} x={Math.max(0, candles.findIndex((k) => k.t >= z.t))} width={candles.length}
            y={y(z.top)} height={Math.max(2, y(z.bottom) - y(z.top))} opacity={0.45}
            className={z.side === "demand" ? "fill-bull" : "fill-bear"}
          />
        ))}
        {levels.map((v) => <line key={v} x1={0} x2={candles.length} y1={y(v)} y2={y(v)} className="stroke-accent" strokeDasharray="4 3" vectorEffect="non-scaling-stroke" />)}
        {candles.map((k, i) => (
          <g key={k.t} className={k.c >= k.o ? "fill-bull stroke-bull" : "fill-bear stroke-bear"}>
            <line x1={i + 0.5} x2={i + 0.5} y1={y(k.h)} y2={y(k.l)} vectorEffect="non-scaling-stroke" />
            <rect x={i + 0.15} width={0.7} y={y(Math.max(k.o, k.c))} height={Math.max(0.6, Math.abs(y(k.o) - y(k.c)))} stroke="none" />
          </g>
        ))}
      </svg>
      {[...levels, a.price].map((v, i) => (
        <span
          key={v} style={{ top: `${y(v)}%`, width: LABELS - 3 }}
          className={`absolute right-0 -translate-y-1/2 truncate text-right font-mono text-[10px] leading-none ${i === levels.length ? "font-semibold text-ink" : "text-accent"}`}
        >
          {price(v)}
        </span>
      ))}
    </>
  );
}

const LockIcon = ({ className = "" }: { className?: string }) => (
  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
    <rect x="4" y="11" width="16" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </svg>
);

// Made-up bar heights for a locked tile, the same every render for the same place.
const fakeProfile = (seed: number) =>
  Array.from({ length: 12 }, (_, i) => 0.25 + 0.7 * Math.abs(Math.sin(seed * 12.9898 + i * 78.233)));

// Starter: a place on the board that Pro fills. Drawn from made-up bars, blurred, behind a lock;
// the real stock is never sent to the browser.
export function LockedTile({ side, seed, name: symbol, onPeek }: { side: "bull" | "bear"; seed: number; name?: string; onPeek?: (key: string | null) => void }) {
  const bull = side === "bull";
  const bars = fakeProfile(seed);
  return (
    <a
      href="/checkout?plan=monthly"
      aria-label="Locked stock: upgrade to Pro to see it"
      onPointerEnter={() => onPeek?.(`locked:${side}:${seed}:${symbol ?? ""}`)}
      onPointerLeave={() => onPeek?.(null)}
      className={`relative block min-h-12 w-full overflow-hidden rounded-[3px] border bg-black/55 ${bull ? "border-bull/20 bg-linear-to-br from-bull/[0.10] to-black/40" : "border-bear/20 bg-linear-to-br from-bear/[0.10] to-black/40"}`}
    >
      <span aria-hidden className="absolute inset-0 blur-[3px]">
        <svg viewBox={`0 0 100 ${bars.length}`} preserveAspectRatio="none" className={`absolute inset-0 h-full w-full ${bull ? "fill-bull" : "fill-bear"}`}>
          {bars.map((v, i) => <rect key={i} x={100 - v * 70} y={i} width={v * 70} height={0.5} opacity={0.35} />)}
        </svg>
        {!symbol && <span className="absolute left-1.5 top-1 h-2 w-10 rounded-sm bg-ink/40" />}
        <span className={`absolute left-13 top-1 h-2 w-6 rounded-sm ${bull ? "bg-bull/50" : "bg-bear/50"}`} />
      </span>
      {/* The name is shown; everything about it stays blurred and made up. */}
      {symbol && (
        <span className={`absolute left-1.5 top-0.5 text-[11px] leading-tight [text-shadow:0_0_3px_var(--page),0_0_6px_var(--page)] ${name}`}>{symbol}</span>
      )}
      <LockIcon className="absolute right-1 top-1 size-3 text-muted" />
    </a>
  );
}

// Starter: sits over the locked places on a side of the board.
export function AccessLocked({ perDay }: { perDay: number }) {
  return (
    <a
      href="/checkout?plan=monthly"
      className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-white/15 bg-[#14141c]/95 py-2 pl-2 pr-3 shadow-[0_10px_40px_-10px_black] backdrop-blur transition-colors hover:border-white/30"
    >
      <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-violet-500/80 text-white">
        <LockIcon className="size-4" />
      </span>
      <span className="leading-tight">
        <span className="block font-display text-sm font-bold">Access locked</span>
        <span className="block text-xs text-muted">Unlock every stock for ₹{perDay} a day</span>
      </span>
      <span aria-hidden className="ml-2 text-muted">→</span>
    </a>
  );
}
