"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Candle, Zone } from "@/lib/engine";
import type { Detail, Row } from "@/lib/feed";
import { clock, distance, distanceLabel, percent, price } from "@/lib/format";
import Link from "next/link";
import Chart from "./Chart";

// The live server itself gets new prices every 30 seconds, so asking more often only repeats the same answer.
const LIVE_EVERY = 10_000;

// `version` changes after every scan. While the market is open the chart does not load again for it: the live candle
// below keeps the price fresh, and the candles and zones are loaded again when a new 5-minute candle starts.
export default function StockDialog({ symbol, row, version, open, watched, onWatch, onClose }: {
  symbol: string;
  // The stock's scan row, for its sector and side.
  row?: Row;
  version: unknown;
  // Market open: the last candle then follows the price.
  open?: boolean;
  watched?: boolean;
  onWatch?: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [tf, setTf] = useState<5 | 15 | 60>(5);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [failed, setFailed] = useState(false);
  // Starter: the stock is past today's own picks. Holds the reason shown with the upgrade link.
  const [locked, setLocked] = useState<string | null>(null);

  // Goes up with each new 5-minute candle.
  const [round, setRound] = useState(0);
  // A chart that could not be loaded is tried again after the next scan.
  const loaded = open && (!failed || locked) ? null : version;

  useEffect(() => ref.current?.showModal(), []);
  useEffect(() => {
    const abort = new AbortController();
    fetch(`/api/stock?symbol=${encodeURIComponent(symbol)}&tf=${tf}`, { signal: abort.signal })
      .then(async (res) => {
        setFailed(!res.ok);
        if (res.ok) setDetail(await res.json());
        else if (res.status === 403) setLocked((await res.json().catch(() => ({}))).error ?? "This stock needs Pro.");
      })
      .catch(() => {
        if (!abort.signal.aborted) setFailed(true);
      });
    return () => abort.abort();
  }, [symbol, tf, round, loaded]);

  // While the market is open, the forming candle is fetched every 10 seconds and merged into the chart's last bar;
  // not while the tab is hidden. (Every 3 seconds was most of the site's server calls.)
  const [live, setLive] = useState<Candle | null>(null);
  useEffect(() => {
    if (!open) return;
    let stopped = false;
    let newest = 0;
    const tick = async () => {
      if (document.hidden) return;
      try {
        const res = await fetch(`/api/live?symbol=${encodeURIComponent(symbol)}`);
        if (!res.ok || stopped) return;
        const candle: Candle = await res.json();
        // Another server can be a moment behind.
        if (stopped || candle.t < newest) return;
        if (newest && candle.t > newest) setRound((n) => n + 1);
        newest = candle.t;
        setLive(candle);
      } catch {}
    };
    const id = setInterval(tick, LIVE_EVERY);
    const back = () => void tick();
    document.addEventListener("visibilitychange", back);
    void tick();
    return () => {
      stopped = true;
      clearInterval(id);
      document.removeEventListener("visibilitychange", back);
    };
  }, [symbol, open]);
  const shown = useMemo(() => (detail && live ? merge(detail, live, tf) : detail), [detail, live, tf]);
  const a = shown?.analysis;
  const record = a && a.record.held + a.record.broke;
  const sweep = a?.sweeps.at(-1);
  const side = a?.side ?? row?.side ?? null;
  const tone = side === "bull" ? "bull" : side === "bear" ? "bear" : null;
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      className={`hud m-auto w-[min(1100px,96vw)] max-w-none overflow-hidden rounded-md border bg-[#07090c] p-0 text-ink shadow-[0_40px_120px_-30px_rgba(0,0,0,1)] backdrop:bg-black/75 backdrop:backdrop-blur-sm ${
        tone === "bull" ? "border-bull/30 [--hud:var(--bull)]" : tone === "bear" ? "border-bear/30 [--hud:var(--bear)]" : "border-white/10"
      }`}
      aria-label={`${symbol} chart`}
    >
      <div className={`flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-white/10 px-4 py-3 ${tone === "bull" ? "bg-linear-to-r from-bull/10 to-transparent" : tone === "bear" ? "bg-linear-to-r from-bear/10 to-transparent" : ""}`}>
        {tone && (
          <span className={`rounded-[3px] px-2 py-0.5 font-mono text-xs font-black tracking-wider text-page ${tone === "bull" ? "bg-bull shadow-[0_0_14px_var(--bull)]" : "bg-bear shadow-[0_0_14px_var(--bear)]"}`}>
            {tone === "bull" ? "BULL" : "BEAR"}
          </span>
        )}
        <h2 className="font-display text-xl font-bold">{symbol}</h2>
        {row && <span className="text-sm text-muted">{row.sector}</span>}
        {a && (
          <>
            <span className="font-mono text-lg tabular-nums">{price(a.price)}</span>
            <span className={`rounded-[3px] px-1.5 py-0.5 font-mono text-xs ${a.fromOpen < 0 ? "bg-bear/15 text-bear" : "bg-bull/15 text-bull"}`}>{percent(a.fromOpen)}</span>
          </>
        )}
        {open && live && (
          <span className="flex items-center gap-1.5 rounded-full bg-bear/15 px-2 py-0.5 text-[11px] font-bold tracking-wider text-bear">
            <span className="relative flex size-2"><span className="absolute inline-flex size-full animate-ping rounded-full bg-bear opacity-75" /><span className="relative size-2 rounded-full bg-bear" /></span>
            LIVE
          </span>
        )}
        {onWatch && (
          <button
            onClick={onWatch} aria-pressed={watched}
            className="flex cursor-pointer items-center gap-1 rounded-full border border-white/10 px-2.5 py-0.5 text-xs text-muted hover:text-ink aria-pressed:border-accent/40 aria-pressed:bg-accent/15 aria-pressed:text-accent"
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill={watched ? "currentColor" : "none"} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" aria-hidden>
              <path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.3-5.5-3-5.5 3 1-6.3L3 9.7l6.2-.9z" />
            </svg>
            {watched ? "In watchlist" : "Watch"}
          </button>
        )}
        <span className="ml-auto flex items-center gap-2">
          <span className="flex rounded-md border border-white/10 bg-white/[0.03] p-0.5 font-mono text-xs">
            {([5, 15, 60] as const).map((m) => (
              <button
                key={m} onClick={() => setTf(m)} aria-pressed={tf === m}
                className="cursor-pointer rounded-[4px] px-2.5 py-1 text-muted transition hover:text-ink aria-pressed:bg-white/10 aria-pressed:font-semibold aria-pressed:text-ink"
              >
                {m === 60 ? "1H" : `${m}M`}
              </button>
            ))}
          </span>
          <button onClick={() => ref.current?.close()} aria-label="Close" className="grid size-8 cursor-pointer place-items-center rounded-md border border-white/10 text-muted hover:border-white/30 hover:text-ink">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg>
          </button>
        </span>
      </div>
      {shown && a ? (
        <>
          <div className="bg-black/40"><Chart data={shown} /></div>
          <dl className="grid grid-cols-2 gap-2 border-t border-white/10 p-3 text-sm md:grid-cols-3 lg:grid-cols-6">
            <ZoneFact name="Supply zone" zone={a.supply} at={a.price} />
            <ZoneFact name="Demand zone" zone={a.demand} at={a.price} />
            <Fact name="Liquidity above" value={a.above.map(price).join(", ")} note="dashed lines" tone="text-amber-300" />
            <Fact name="Liquidity below" value={a.below.map(price).join(", ")} note="dashed lines" tone="text-amber-300" />
            <Fact
              name="Zone record"
              value={record ? `Held ${a.record.held} of ${record}` : ""}
              note={record ? `zones on this chart that price came back to` : undefined}
            />
            <Fact
              name="Last sweep"
              value={sweep ? `${sweep.side === "high" ? "Above" : "Below"} ${price(sweep.p)}` : ""}
              note={sweep ? `${clock(sweep.t, true)}, closed back ${sweep.side === "high" ? "below" : "above"}` : undefined}
            />
          </dl>
        </>
      ) : (
        locked ? (
          <div className="relative">
            <LockedChart />
            <div className="absolute inset-0 grid place-items-center p-6 text-center">
              <div className="max-w-sm space-y-4 rounded-2xl border border-white/15 bg-[#0f1115]/95 p-6 shadow-2xl">
                <span className="mx-auto grid size-10 place-items-center rounded-xl bg-violet-500/80 text-white" aria-hidden>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-5">
                    <rect x="4" y="11" width="16" height="10" rx="2" />
                    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                  </svg>
                </span>
                <p className="font-display font-bold">Access locked</p>
                <p className="text-sm text-ink/90">{locked}</p>
                <Link href="/checkout?plan=monthly" className="btn inline-block px-5 py-2 text-sm">Unlock every stock with Pro →</Link>
              </div>
            </div>
          </div>
        ) : (
          <p className="grid h-[500px] place-items-center text-sm text-muted">
            {failed ? "This chart could not be loaded. Close it and try again." : "Loading candles…"}
          </p>
        )
      )}
    </dialog>
  );
}

function Fact({ name, value, note, tone }: { name: string; value: string; note?: string; tone?: string }) {
  return (
    <div className="rounded-[4px] border border-white/[0.06] bg-white/[0.03] px-3 py-2">
      <dt className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted">{name}</dt>
      <dd className={`mt-0.5 font-mono text-[13px] ${value ? tone ?? "text-ink" : "text-muted"}`}>{value || "None nearby"}</dd>
      {value && note && <dd className="text-[11px] text-muted">{note}</dd>}
    </div>
  );
}

function ZoneFact({ name, zone, at }: { name: string; zone: Zone | null; at: number }) {
  return (
    <Fact
      name={name}
      value={zone ? `${price(zone.bottom)} – ${price(zone.top)}` : ""}
      note={zone ? `${distanceLabel(distance(at, zone))}, ${zone.tested ? "tested" : "fresh"}` : undefined}
      tone={zone?.side === "demand" ? "text-bull" : "text-bear"}
    />
  );
}

// Folds the forming 5-minute candle into the chart's candles at any timeframe, and moves the price with it.
function merge(d: Detail, k: Candle, tf: number): Detail {
  const size = tf * 60;
  const bucket = k.t - ((k.t - 2700) % size);
  const candles = d.candles.slice();
  const last = candles.at(-1);
  if (!last || bucket < last.t) return d;
  if (bucket > last.t) candles.push({ ...k, t: bucket });
  else
    candles[candles.length - 1] = tf === 5 ? { ...k } : { ...last, h: Math.max(last.h, k.h), l: Math.min(last.l, k.l), c: k.c };
  const open = d.analysis.price / (1 + d.analysis.fromOpen / 100);
  return { ...d, candles, analysis: { ...d.analysis, price: k.c, fromOpen: ((k.c - open) / open) * 100 } };
}

// Starter, past today's picks: the chart and the figures below it, made up and blurred. The server sent nothing
// about this stock, so there is nothing real behind the blur.
const LOCKED_FACTS = ["Supply zone", "Demand zone", "Liquidity above", "Liquidity below", "Zone record", "Last sweep"];
function LockedChart() {
  const candles = Array.from({ length: 70 }, (_, i) => {
    const mid = 50 + Math.sin(i / 7) * 18 + Math.sin(i / 2.3) * 6 - i * 0.25;
    const body = 2 + Math.abs(Math.sin(i * 1.7)) * 6;
    const up = Math.sin(i * 2.1) > -0.2;
    return { x: i * 1.4 + 1, top: mid - body / 2, body, wick: body + 4 + Math.abs(Math.sin(i)) * 6, up };
  });
  return (
    <div aria-hidden className="pointer-events-none select-none">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="h-[420px] w-full bg-black/40 blur-[5px]">
        <rect x={0} y={60} width={100} height={8} className="fill-bull/15" />
        <rect x={0} y={22} width={100} height={6} className="fill-bear/15" />
        {candles.map((k) => (
          <g key={k.x} className={k.up ? "fill-bull stroke-bull" : "fill-bear stroke-bear"}>
            <line x1={k.x} x2={k.x} y1={k.top + k.body / 2 - k.wick / 2} y2={k.top + k.body / 2 + k.wick / 2} vectorEffect="non-scaling-stroke" />
            <rect x={k.x - 0.45} width={0.9} y={k.top} height={k.body} stroke="none" />
          </g>
        ))}
      </svg>
      <dl className="grid grid-cols-2 gap-2 border-t border-white/10 p-3 text-sm md:grid-cols-3 lg:grid-cols-6">
        {LOCKED_FACTS.map((name) => (
          <div key={name} className="rounded-[4px] border border-white/[0.06] bg-white/[0.03] px-3 py-2">
            <dt className="font-mono text-[9px] uppercase tracking-[0.16em] text-muted">{name}</dt>
            <dd className="mt-0.5 font-mono text-[13px] text-ink blur-[4px]">00.00 – 00.00</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
