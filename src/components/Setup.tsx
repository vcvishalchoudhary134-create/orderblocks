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
  return (
    <button className={`${frame(p)} min-h-12`} {...events(p)}>
      <svg viewBox={`0 0 100 ${bins}`} preserveAspectRatio="none" className={`absolute inset-0 h-full w-full ${bull ? "fill-bull" : "fill-bear"}`} aria-hidden>
        {r.profile.map((v, i) => (
          <rect key={i} x={100 - v * 70} y={bins - 1 - i} width={v * 70} height={0.5} opacity={inZone(i) ? 0.95 : 0.3} />
        ))}
        <line x1={72} x2={100} y1={at} y2={at} className="stroke-ink" strokeDasharray="3 2" vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="absolute inset-x-1.5 top-0.5 flex gap-x-1 overflow-hidden whitespace-nowrap pr-5 text-[11px] leading-tight [text-shadow:0_0_3px_var(--page),0_0_6px_var(--page)]">
        <span className={name}>{r.symbol}</span>
        <span className={`font-mono text-[9.5px] leading-[15px] ${tint(r)}`}>{percent(r.fromOpen)}</span>
      </span>
      <span className="absolute right-1 top-0.5 rounded-sm bg-page/80 px-1 font-mono text-[10px]">{rank}</span>
      {(r.sweep || (zone && distance(r.price, zone) <= AT_ZONE)) && (
        <span className={`absolute bottom-0.5 left-1.5 rounded-[2px] px-1 font-mono text-[8px] font-bold uppercase leading-3 tracking-wider ${bull ? "bg-bull/20 text-bull" : "bg-bear/20 text-bear"}`}>
          {zone && distance(r.price, zone) <= AT_ZONE ? "At zone" : "Sweep"}
        </span>
      )}
      <Rvol r={r} className="absolute bottom-0.5 right-1 rounded-sm bg-page/80 px-1 text-[9px] leading-3" />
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
    <button className={`${frame(p)} flex min-h-36 flex-col px-2 py-1.5`} {...events(p)}>
      <span className="flex w-full items-center gap-2 leading-tight">
        <span className={`shrink-0 whitespace-nowrap rounded-[3px] px-2 font-mono text-[11px] font-black tracking-wider text-page ${bull ? "bg-bull shadow-[0_0_14px_var(--bull)]" : "bg-bear shadow-[0_0_14px_var(--bear)]"}`}>
          {bull ? "BULL" : "BEAR"} {rank}
        </span>
        <span className={`${name} truncate text-base leading-tight`}>{r.symbol}</span>
        <span className={`font-mono text-xs ${tint(r)}`}>{percent(r.fromOpen)}</span>
        <span className="ml-auto whitespace-nowrap font-mono text-[10px]">
          {zone && <span className={`mr-2 ${distance(r.price, zone) <= AT_ZONE ? "text-accent" : "text-muted"}`}>{distanceLabel(distance(r.price, zone))}</span>}
          <span className="text-muted">STR</span> <b>{r.score}</b>
        </span>
      </span>
      <span className="relative my-1 block min-h-0 w-full flex-1">{detail && <Candles detail={detail} />}</span>
      <span className="grid w-full grid-cols-[auto_1fr_auto_auto_auto] gap-x-3 whitespace-nowrap text-[10px] leading-tight">
        {facts.map(([label]) => <span key={label} className="font-mono text-[9px] uppercase tracking-wider text-muted">{label}</span>)}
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
