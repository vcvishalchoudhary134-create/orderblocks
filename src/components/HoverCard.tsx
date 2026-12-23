"use client";

import { useEffect, useRef, useState } from "react";
import type { Detail, Row } from "@/lib/feed";
import { distance, distanceLabel, HIGH_RVOL, percent, price, rvolLabel } from "@/lib/format";

const day = (t: number) => Math.floor((t + 19800) / 86400);
const hhmm = (t: number) => new Date(t * 1000).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Kolkata" });

// A quick look at a ranked stock while the pointer rests on its box: levels, risk to reward, and today's candles.
export default function HoverCard({ row, rank }: { row: Row; rank: number }) {
  const cache = useRef(new Map<string, Detail>());
  const [detail, setDetail] = useState<Detail | null>(null);
  useEffect(() => {
    const hit = cache.current.get(row.symbol);
    if (hit) return setDetail(hit);
    setDetail(null);
    const abort = new AbortController();
    // Wait a moment so sweeping the pointer across boxes doesn't fire a request for each.
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(`/api/stock?symbol=${encodeURIComponent(row.symbol)}&tf=5`, { signal: abort.signal });
        if (!res.ok) return;
        const data: Detail = await res.json();
        cache.current.set(row.symbol, data);
        setDetail(data);
      } catch {}
    }, 120);
    return () => {
      clearTimeout(timer);
      abort.abort();
    };
  }, [row.symbol]);

  const bull = row.side === "bull";
  const zone = bull ? row.demand : row.supply;
  const a = detail?.analysis;
  const today = detail ? detail.candles.filter((k) => day(k.t) === day(detail.candles.at(-1)!.t)) : [];
  // Running VWAP through the day, when the feed has volume.
  const vwap = today.reduce<{ pv: number; v: number; out: (number | null)[] }>(
    (acc, k) => {
      const pv = acc.pv + ((k.h + k.l + k.c) / 3) * (k.v ?? 0);
      const v = acc.v + (k.v ?? 0);
      return { pv, v, out: [...acc.out, v ? pv / v : null] };
    },
    { pv: 0, v: 0, out: [] },
  ).out;
  const lastVwap = vwap.at(-1) ?? null;
  const r = a?.above.slice(0, 3) ?? [];
  const s = a?.below.slice(0, 2) ?? [];
  // Target the next level the move heads for; the stop sits past the far edge of the zone.
  const target = bull ? r[0] : s[0];
  const stop = zone ? (bull ? zone.bottom : zone.top) : undefined;
  const rr = target !== undefined && stop !== undefined && Math.abs(row.price - stop) > 0 ? Math.abs(target - row.price) / Math.abs(row.price - stop) : null;
  const rec = a?.record;
  const sweep = a?.sweeps.at(-1);

  const facts: [string, React.ReactNode, string?][] = [
    ["Rank", `#${rank} ${bull ? "bullish" : "bearish"}`],
    ["Strength", row.score],
    ["RVOL", rvolLabel(row.rvol), row.rvol !== null && row.rvol >= HIGH_RVOL ? "text-accent" : ""],
    ["VWAP", lastVwap ? price(lastVwap) : "–"],
    ["vs VWAP", lastVwap ? percent(((row.price - lastVwap) / lastVwap) * 100) : "–", lastVwap ? (row.price >= lastVwap ? "text-bull" : "text-bear") : ""],
    ["Zone", zone ? `${price(zone.bottom)}–${price(zone.top)}` : "none", bull ? "text-bull" : "text-bear"],
    ["Distance", zone ? distanceLabel(distance(row.price, zone)) : "–"],
    ["R1 / R2", r.length ? r.slice(0, 2).map(price).join(" / ") : "–", "text-amber-300"],
    ["S1 / S2", s.length ? s.map(price).join(" / ") : "–", "text-amber-300"],
    ["R:R", rr !== null ? `1 : ${rr.toFixed(1)}` : "–", rr !== null && rr >= 2 ? "text-bull" : ""],
    ["Zone record", rec ? `held ${rec.held} · broke ${rec.broke}` : "–"],
    ["Last sweep", sweep ? `${sweep.side === "high" ? "High" : "Low"} ${price(sweep.p)} · ${hhmm(sweep.t)}` : "none"],
    ["Day range", `${price(row.low)}–${price(row.high)}`],
  ];

  return (
    <div
      className={`hud pointer-events-none flex max-h-full w-[440px] flex-col overflow-hidden rounded-md border bg-black/85 p-3 text-[11px] shadow-2xl backdrop-blur-xl ${
        bull ? "border-bull/40 [--hud:var(--bull)] shadow-[0_0_40px_-12px_var(--bull)]" : "border-bear/40 [--hud:var(--bear)] shadow-[0_0_40px_-12px_var(--bear)]"
      }`}
    >
      <div className="flex items-center gap-2">
        <span className={`rounded-[3px] px-2 font-mono text-[11px] font-black tracking-wider text-page ${bull ? "bg-bull" : "bg-bear"}`}>{bull ? "BULL" : "BEAR"}</span>
        <b className="font-display text-base">{row.symbol}</b>
        <span className="text-muted">{row.sector}</span>
        <span className="ml-auto font-mono text-sm">{price(row.price)}</span>
        <span className={`font-mono ${row.fromOpen < 0 ? "text-bear" : "text-bull"}`}>{percent(row.fromOpen)}</span>
      </div>
      <dl className="mt-2 grid grid-cols-2 gap-x-5 gap-y-1 border-y border-white/10 py-2">
        {facts.map(([label, value, tone]) => (
          <div key={label} className="flex justify-between gap-2">
            <dt className="font-mono text-[9px] uppercase tracking-wider text-muted">{label}</dt>
            <dd className={`truncate font-mono ${tone || "text-ink"}`}>{value}</dd>
          </div>
        ))}
      </dl>
      <div className="relative mt-2 h-44 min-h-16 shrink">
        {today.length > 1 ? <Chart candles={today} vwap={vwap} zone={zone} r={r} s={s} /> : <div className="h-full animate-pulse rounded bg-white/5" />}
      </div>
    </div>
  );
}

function Chart({ candles, vwap, zone, r, s }: {
  candles: Detail["candles"];
  vwap: (number | null)[];
  zone: Row["demand"];
  r: number[];
  s: number[];
}) {
  const lows = candles.map((k) => k.l);
  const highs = candles.map((k) => k.h);
  // Fit the candles, the zone and the nearest level on each side; farther levels are drawn only if they fit.
  let lo = Math.min(...lows, zone?.bottom ?? Infinity, s[0] ?? Infinity);
  let hi = Math.max(...highs, zone?.top ?? -Infinity, r[0] ?? -Infinity);
  const pad = (hi - lo) * 0.06 || 1;
  lo -= pad;
  hi += pad;
  const n = candles.length;
  const W = 100;
  const x = (i: number) => ((i + 0.5) / n) * (W - 12);
  const y = (v: number) => ((hi - v) / (hi - lo)) * 100;
  const levels = [
    ...r.map((v, i) => ({ v, label: `R${i + 1}` })),
    ...s.map((v, i) => ({ v, label: `S${i + 1}` })),
  ].filter((l) => l.v > lo && l.v < hi);
  const vline = vwap.map((v, i) => (v ? `${i && vwap[i - 1] ? "L" : "M"}${x(i)} ${y(v)}` : "")).join("");
  return (
    <>
      <svg viewBox={`0 0 ${W} 100`} preserveAspectRatio="none" className="absolute inset-0 h-[calc(100%-14px)] w-full overflow-visible">
        {zone && (
          <rect x={0} width={W - 12} y={y(zone.top)} height={Math.max(0.8, y(zone.bottom) - y(zone.top))} className={zone.side === "demand" ? "fill-bull/25" : "fill-bear/25"} />
        )}
        {levels.map((l) => (
          <line key={l.label} x1={0} x2={W - 12} y1={y(l.v)} y2={y(l.v)} strokeDasharray="3 2" vectorEffect="non-scaling-stroke" className={l.label[0] === "R" ? "stroke-amber-300/70" : "stroke-bear/70"} />
        ))}
        {vline && <path d={vline} fill="none" strokeWidth={1.2} vectorEffect="non-scaling-stroke" className="stroke-violet-400" />}
        {candles.map((k, i) => (
          <g key={k.t} className={k.c >= k.o ? "fill-bull stroke-bull" : "fill-bear stroke-bear"}>
            <line x1={x(i)} x2={x(i)} y1={y(k.h)} y2={y(k.l)} vectorEffect="non-scaling-stroke" />
            <rect x={x(i) - 0.32 * ((W - 12) / n)} width={0.64 * ((W - 12) / n)} y={y(Math.max(k.o, k.c))} height={Math.max(0.5, Math.abs(y(k.o) - y(k.c)))} stroke="none" />
          </g>
        ))}
      </svg>
      {/* Labels in HTML so the text isn't stretched with the chart. */}
      <div className="pointer-events-none absolute inset-y-0 right-0 h-[calc(100%-14px)] w-[11%] font-mono text-[9px]">
        {levels.map((l) => (
          <span key={l.label} className={`absolute right-0 -translate-y-1/2 font-bold ${l.label[0] === "R" ? "text-amber-300" : "text-bear"}`} style={{ top: `${y(l.v)}%` }}>
            {l.label}
          </span>
        ))}
        {zone && <span className={`absolute right-0 -translate-y-1/2 font-bold ${zone.side === "demand" ? "text-bull" : "text-bear"}`} style={{ top: `${y((zone.top + zone.bottom) / 2)}%` }}>Z</span>}
      </div>
      <div className="absolute inset-x-0 bottom-0 flex h-3 justify-between pr-[12%] font-mono text-[9px] text-muted">
        {[candles[0], candles[Math.floor(n / 2)], candles[n - 1]].map((k) => <span key={k.t}>{hhmm(k.t)}</span>)}
      </div>
      <span className="absolute left-1 top-0 flex gap-3 font-mono text-[9px]">
        <span className="text-violet-400">— VWAP</span>
        <span className="text-amber-300">- - R</span>
        <span className="text-bear">- - S</span>
      </span>
    </>
  );
}

const LOCKED_FACTS = ["Rank", "Strength", "RVOL", "VWAP", "vs VWAP", "Zone", "Distance", "R1 / R2", "S1 / S2", "R:R", "Zone record", "Last sweep", "Day range"];

// Starter: the quick look for a locked place on the board. Same frame as HoverCard, but every value and the chart
// are made up and blurred; nothing about the real stock is known in the browser.
export function LockedHoverCard({ side, rank, symbol, perDay }: { side: "bull" | "bear"; rank: number; symbol?: string; perDay?: number }) {
  const bull = side === "bull";
  const wave = Array.from({ length: 40 }, (_, i) => 50 + Math.sin(i / 3 + rank) * 18 + Math.sin(i / 1.3 + rank * 2) * 7 + (bull ? -i : i) * 0.6);
  return (
    <div
      className={`hud pointer-events-none flex max-h-full w-[440px] flex-col overflow-hidden rounded-md border bg-black/85 p-3 text-[11px] shadow-2xl backdrop-blur-xl ${
        bull ? "border-bull/40 [--hud:var(--bull)] shadow-[0_0_40px_-12px_var(--bull)]" : "border-bear/40 [--hud:var(--bear)] shadow-[0_0_40px_-12px_var(--bear)]"
      }`}
    >
      <div className="flex items-center gap-2">
        <span className={`rounded-[3px] px-2 font-mono text-[11px] font-black tracking-wider text-page ${bull ? "bg-bull" : "bg-bear"}`}>{bull ? "BULL" : "BEAR"}</span>
        {symbol ? <b className="font-display text-base">{symbol}</b> : <span aria-hidden className="select-none font-display text-base font-bold blur-[5px]">STOCKNAME</span>}
        <span className="ml-auto select-none font-mono text-sm blur-[5px]" aria-hidden>0,000.00</span>
      </div>
      <dl className="mt-2 grid grid-cols-2 gap-x-5 gap-y-1 border-y border-white/10 py-2">
        {LOCKED_FACTS.map((label) => (
          <div key={label} className="flex justify-between gap-2">
            <dt className="font-mono text-[9px] uppercase tracking-wider text-muted">{label}</dt>
            <dd className="select-none font-mono text-ink blur-[4px]" aria-hidden>{label === "Rank" ? `#${rank}` : "00.00"}</dd>
          </div>
        ))}
      </dl>
      <div className="relative mt-2 h-32 shrink blur-[4px]" aria-hidden>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
          <path d={wave.map((v, i) => `${i ? "L" : "M"}${(i / 39) * 100} ${v}`).join("")} fill="none" strokeWidth={2} vectorEffect="non-scaling-stroke" className={bull ? "stroke-bull" : "stroke-bear"} />
        </svg>
      </div>
      <div className="mt-2 flex items-center gap-2 border-t border-white/10 pt-2">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-3.5 text-violet-300" aria-hidden>
          <rect x="4" y="11" width="16" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-violet-300">Access locked</span>
        {perDay ? <span className="ml-auto text-accent">Unlock for ₹{perDay} a day →</span> : null}
      </div>
    </div>
  );
}
