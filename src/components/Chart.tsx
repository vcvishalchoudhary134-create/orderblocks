"use client";

import { useState } from "react";
import { istDay, type Zone } from "@/lib/engine";
import type { Detail } from "@/lib/feed";
import { clock, price } from "@/lib/format";
import { useWidth } from "./useWidth";

const HEIGHT = 500;
const RIGHT = 66;
const BOTTOM = 22;

const same = (a: Zone, b: Zone | null) => a.side === b?.side && a.t === b.t;

function niceTicks(min: number, max: number) {
  const rough = (max - min) / 6;
  const unit = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((m) => m * unit).find((s) => s >= rough)!;
  const first = Math.ceil(min / step);
  return Array.from({ length: Math.floor(max / step) - first + 1 }, (_, i) => (first + i) * step);
}

export default function Chart({ data }: { data: Detail }) {
  const [ref, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<number | null>(null);
  const { candles, analysis: a } = data;

  const highs = Math.max(...candles.map((k) => k.h));
  const lows = Math.min(...candles.map((k) => k.l));
  const reach = (highs - lows) * 0.4;
  // Stretch the scale to include the nearest zones when they are just off the candles.
  const near = [a.demand, a.supply].filter(
    (z): z is Zone => !!z && z.top < highs + reach && z.bottom > lows - reach,
  );
  const max = Math.max(highs, ...near.map((z) => z.top));
  const min = Math.min(lows, ...near.map((z) => z.bottom));
  const pad = (max - min) * 0.04;

  const plotW = Math.max(0, width - RIGHT);
  const plotH = HEIGHT - BOTTOM;
  const step = plotW / candles.length;
  const x = (i: number) => (i + 0.5) * step;
  const y = (p: number) => ((max + pad - p) / (max - min + 2 * pad)) * plotH;

  const zones = a.zones.filter((z) => z.top > min && z.bottom < max);
  const liquidity = [...a.above, ...a.below].filter((p) => p > min && p < max);
  const ticks = niceTicks(min, max);
  const days = candles.flatMap((k, i) =>
    i && istDay(k.t) !== istDay(candles[i - 1].t) ? [i] : [],
  );
  const k = hover === null ? null : candles[Math.min(hover, candles.length - 1)];

  return (
    <div
      ref={ref}
      className="relative"
      tabIndex={0}
      role="group"
      aria-label={`${data.symbol} candle chart. Use left and right arrow keys to read candles.`}
      onKeyDown={(e) => {
        const d = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
        if (!d) return;
        e.preventDefault();
        setHover((h) => Math.max(0, Math.min(candles.length - 1, (h ?? candles.length) + d)));
      }}
      onBlur={() => setHover(null)}
      onPointerLeave={() => setHover(null)}
      onPointerMove={(e) => {
        const i = Math.floor((e.clientX - e.currentTarget.getBoundingClientRect().left) / step);
        setHover(i >= 0 && i < candles.length ? i : null);
      }}
    >
      <svg width={width} height={HEIGHT} className="block text-[11px]" aria-hidden>
        {ticks.map((p) => (
          <g key={p}>
            <line x1={0} x2={plotW} y1={y(p)} y2={y(p)} className="stroke-line" />
            {Math.abs(y(p) - y(a.price)) > 16 && (
              <text x={plotW + 6} y={y(p) + 4} className="fill-muted">{price(p)}</text>
            )}
          </g>
        ))}
        {days.map((i) => (
          <g key={i}>
            <line x1={i * step} x2={i * step} y1={0} y2={plotH} className="stroke-muted" strokeDasharray="1 4" />
            <text x={i * step + 4} y={HEIGHT - 6} className="fill-muted">{clock(candles[i].t, true)}</text>
          </g>
        ))}
        {zones.map((z) => {
          const from = Math.max(0, candles.findIndex((c) => c.t >= z.t)) * step;
          const top = Math.max(0, y(z.top));
          const main = same(z, a.demand) || same(z, a.supply);
          const color = z.side === "demand" ? "fill-bull" : "fill-bear";
          return (
            <g key={`${z.side}${z.t}`}>
              <rect
                x={from} y={top} width={plotW - from}
                height={Math.max(2, Math.min(plotH, y(z.bottom)) - top)}
                className={color} opacity={main ? 0.24 : 0.1}
              />
            </g>
          );
        })}
        {liquidity.map((p) => (
          <line key={p} x1={0} x2={plotW} y1={y(p)} y2={y(p)} className="stroke-ink" strokeDasharray="6 4" opacity={0.55} />
        ))}
        {/* Sweeps: the level that was taken, and a marker on the candle that ran past it and closed back. */}
        {a.sweeps.map((w, n) => {
          const i = candles.findIndex((k) => k.t === w.t);
          if (i < 0) return null;
          const high = w.side === "high";
          const tip = high ? y(candles[i].h) - 4 : y(candles[i].l) + 4;
          const s = high ? -1 : 1;
          return (
            <g key={`${w.side}${w.t}${w.p}-${n}`} className={high ? "fill-bear stroke-bear" : "fill-bull stroke-bull"}>
              <line x1={x(Math.max(0, i - 8))} x2={x(i)} y1={y(w.p)} y2={y(w.p)} strokeDasharray="2 2" opacity={0.8} />
              <path d={`M${x(i)} ${tip}l-4 ${s * 7}h8z`} stroke="none" />
              <text x={x(i)} y={tip + s * 16} textAnchor="middle" stroke="none" className="text-[9px] font-semibold">Sweep</text>
            </g>
          );
        })}
        {candles.map((c, i) => {
          const up = c.c >= c.o;
          const w = Math.max(1, step * 0.65);
          return (
            <g key={c.t} className={up ? "fill-panel stroke-bull" : "fill-bear stroke-bear"}>
              <line x1={x(i)} x2={x(i)} y1={y(c.h)} y2={y(c.l)} />
              <rect x={x(i) - w / 2} width={w} y={y(Math.max(c.o, c.c))} height={Math.max(1, Math.abs(y(c.o) - y(c.c)))} />
            </g>
          );
        })}
        {zones.filter((z) => same(z, a.demand) || same(z, a.supply)).map((z) => (
          <text
            key={z.side} x={plotW - 6} y={Math.max(12, (y(z.top) + y(z.bottom)) / 2 + 4)} textAnchor="end"
            className="fill-ink stroke-panel font-semibold" strokeWidth={3} paintOrder="stroke"
          >
            {z.side === "demand" ? "Demand" : "Supply"}
          </text>
        ))}
        <rect x={plotW + 1} y={y(a.price) - 9} width={RIGHT - 1} height={18} className="fill-ink" />
        <text x={plotW + 6} y={y(a.price) + 4} className="fill-panel font-semibold">{price(a.price)}</text>
        {hover !== null && k && <line x1={x(hover)} x2={x(hover)} y1={0} y2={plotH} className="stroke-muted" />}
      </svg>
      <p className="pointer-events-none absolute left-2 top-1 bg-panel/85 px-1 text-xs" aria-live="polite">
        {k && (
          <>
            {clock(k.t, true)} <b>O</b> {price(k.o)} <b>H</b> {price(k.h)} <b>L</b> {price(k.l)} <b>C</b> {price(k.c)}
          </>
        )}
      </p>
    </div>
  );
}
