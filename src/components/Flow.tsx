"use client";

import { useEffect, useMemo, useState } from "react";
import type { Row } from "@/lib/feed";
import { INSTRUMENTS, NON_FNO } from "@/lib/universe";
import { percent } from "@/lib/format";
import { useWidth } from "./useWidth";

const STEPS = 25; // 15-minute points in a 09:15 to 15:30 session
const HOURS = [["10:00", 3], ["11:00", 7], ["12:00", 11], ["13:00", 15], ["14:00", 19], ["15:00", 23]] as const;
const BARS = 40; // width of the distribution beside the last point
const GAP = 36; // space between this panel and the first column of tiles
const BINS = 40;

type Box = { x: number; right: number; top: number; bottom: number };

// Starter: made-up paths that fill the chart where Pro draws every stock, shown blurred. They follow no real stock.
type Ghost = { side: "bull" | "bear"; path: number[] };
const noise = (k: number) => {
  const v = Math.sin(k * 12.9898) * 43758.5453;
  return v - Math.floor(v);
};
function ghostPaths(counts: { bull: number; bear: number }, length: number, limit: number): Ghost[] {
  return (["bull", "bear"] as const).flatMap((side) =>
    Array.from({ length: counts[side] }, (_, n) => {
      const seed = n * 31 + (side === "bull" ? 7 : 101);
      const end = (side === "bull" ? 1 : -1) * limit * (0.04 + 0.8 * noise(seed) ** 1.6);
      let wander = 0;
      const path = Array.from({ length }, (_, i) => {
        if (!i) return 0;
        wander = wander * 0.7 + (noise(seed + i * 3.1) - 0.5) * limit * 0.12;
        return end * Math.min(1, (i / (length - 1)) * (1.2 + noise(seed + 5))) + wander;
      });
      return { side, path };
    }),
  );
}

// Every stock's path since the open. Each ranked stock's line runs on into its own box on the board.
export default function Flow({ rows, indices, first, open, active, onHover, onPick, ghosts }: {
  rows: Row[];
  // Starter: how many locked stocks to draw as blurred made-up lines on each side.
  ghosts?: { bull: number; bear: number };
  open?: boolean;
  indices: Row[];
  first: { bull: Row[]; bear: Row[] };
  active: string | null;
  onHover: (symbol: string | null) => void;
  onPick: (symbol: string) => void;
}) {
  const [ref, width, height] = useWidth<HTMLDivElement>();
  // Where each ranked stock's box sits, measured from the page: the middle of its left edge.
  const [boxes, setBoxes] = useState<Record<string, Box>>({});
  useEffect(() => {
    const measure = () => {
      const panel = ref.current?.getBoundingClientRect();
      if (!panel) return;
      const found: Record<string, Box> = {};
      document.querySelectorAll<HTMLElement>("[data-link]").forEach((el) => {
        const box = el.getBoundingClientRect();
        if (box.width) found[el.dataset.link!] = { x: box.left - panel.left, right: box.right - panel.left, top: box.top - panel.top, bottom: box.bottom - panel.top };
      });
      setBoxes(found);
    };
    measure();
    addEventListener("resize", measure);
    return () => removeEventListener("resize", measure);
  }, [ref, width, height, rows, first]);
  const roomy = width > 440;
  const left = roomy ? 122 : 0;
  const plot = Math.max(0, width - left - BARS);
  const middle = height / 2;
  // The scale follows the F&O stocks only; a Non-F&O line that goes further is held at the edge.
  const limit = Math.max(1, ...rows.filter((r) => r.sector !== NON_FNO).flatMap((r) => r.path.map(Math.abs)));
  const x = (i: number) => left + (Math.min(i, STEPS) / STEPS) * plot;
  const y = (v: number) => middle - Math.sign(v) * Math.min(1, Math.abs(v) / limit) ** 0.75 * (middle - 22);
  const steps = Math.max(2, ...rows.map((r) => r.path.length));
  const fake = useMemo(() => (ghosts ? ghostPaths(ghosts, steps, limit) : []), [ghosts?.bull, ghosts?.bear, steps, limit]); // eslint-disable-line react-hooks/exhaustive-deps -- the counts, not the object
  const line = (r: Pick<Row, "path">) => r.path.map((v, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join("");
  const now = x(Math.max(1, ...rows.map((r) => r.path.length - 1)));
  const on = rows.find((r) => r.symbol === active);
  const levels = [1, 3, 6].filter((v) => v <= limit).flatMap((v) => [v, -v]);

  // The outer edge of the green and red bundles, filled back to 0% as a soft curtain of light.
  const longest = Math.max(1, ...rows.map((r) => r.path.length));
  const edge = (side: "bull" | "bear") => {
    const pick = side === "bull" ? Math.max : Math.min;
    const bundle: Pick<Row, "side" | "path">[] = [...rows, ...fake];
    const pts = Array.from({ length: longest }, (_, i) => pick(0, ...bundle.filter((r) => r.side === side && i < r.path.length).map((r) => r.path[i])));
    return `M${x(0)} ${middle}` + pts.map((v, i) => `L${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join("") + `L${x(longest - 1)} ${middle}Z`;
  };
  const reach = (side: "bull" | "bear") => {
    const list = rows.filter((r) => r.side === side).map((r) => y(r.fromOpen));
    return list.length ? (side === "bull" ? Math.min(...list) : Math.max(...list)) : middle;
  };

  // How many stocks sit at each level, as bars level with the % scale: green above 0%, red below.
  const counts: number[] = Array(BINS).fill(0);
  for (const r of rows) counts[Math.min(BINS - 1, Math.floor((y(r.fromOpen) / (height || 1)) * BINS))]++;
  const most = Math.max(1, ...counts);

  // The boards' columns, front to back, and the gaps between the boxes in each one.
  const columns: Box[][] = [];
  for (const b of Object.values(boxes).sort((a, b) => a.x - b.x)) {
    const column = columns.find((c) => Math.abs(c[0].x - b.x) < 4);
    if (column) column.push(b);
    else columns.push([b]);
  }
  const lanes = columns.map((c) => {
    c.sort((a, b) => a.top - b.top);
    return [c[0].top - 2, ...c.slice(1).map((b, i) => (c[i].bottom + b.top) / 2), c[c.length - 1].bottom + 2];
  });
  const nearest = (list: number[], v: number) => list.reduce((a, b) => (Math.abs(b - v) < Math.abs(a - v) ? b : a));

  // The curve bends before the first column, then threads through the gaps between boxes until it reaches its own one,
  // so every line is seen to end at its box.
  const measured = rows.filter((r) => r.side && boxes[r.symbol]);
  const links = measured.length
    ? measured.map((r) => {
        const box = boxes[r.symbol];
        const to = (box.top + box.bottom) / 2;
        const k = columns.findIndex((c) => c.includes(box));
        const at = (j: number) => (j === k ? to : nearest(lanes[j], to));
        const from = y(r.fromOpen);
        const front = columns[0][0].x;
        const bend = (now + front) / 2;
        let d = `M${now} ${from}C${bend} ${from} ${bend} ${at(0)} ${front} ${at(0)}`;
        for (let j = 0; j < k; j++) {
          const gutter = (Math.max(...columns[j].map((b) => b.right)) + columns[j + 1][0].x) / 2;
          d += `L${gutter} ${at(j)}L${gutter} ${at(j + 1)}`;
        }
        return { r, d: d + `L${box.x} ${to}` };
      })
    : (["bull", "bear"] as const).flatMap((side) =>
        first[side].map((r, i, all) => {
          const to = ((i + 0.5) / all.length) * (middle - 4) + (side === "bull" ? 0 : middle + 4);
          const from = y(r.fromOpen);
          const end = width + GAP;
          const bend = (now + end) / 2;
          return { r, d: `M${now} ${from}C${bend} ${from} ${bend} ${to} ${end} ${to}` };
        }),
      );
  // Arrows run along each moving stock's path and, where there is one, on into its tile.
  const arrows = width
    ? rows.filter((r) => r.side).map((r) => ({ r, d: line(r) + (links.find((l) => l.r === r)?.d.replace("M", "L") ?? "") }))
    : [];

  return (
    <div className="flex min-h-0 flex-col">
      <div
        ref={ref}
        className="hud relative h-[340px] flex-none cursor-crosshair rounded-[3px] border border-white/[0.06] bg-black/30 [--hud:rgba(255,255,255,.35)] sm:h-[620px] xl:h-auto xl:min-h-0 xl:flex-1"
        onPointerLeave={() => onHover(null)}
        onPointerMove={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          const i = Math.round(((e.clientX - box.left - left) / plot) * STEPS);
          if (i < 0 || !rows.length) return onHover(null);
          const at = e.clientY - box.top;
          const gap = (r: Row) => Math.abs(y(r.path[Math.min(i, r.path.length - 1)]) - at);
          onHover(rows.reduce((a, b) => (gap(b) < gap(a) ? b : a)).symbol);
        }}
        onClick={() => active && onPick(active)}
      >
        <svg width={width} height={height} className="absolute inset-0 overflow-visible font-mono text-[10px]" role="img" aria-label="Path of every stock from today's open">
          <defs>
            <filter id="fglow" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2.2" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
            <filter id="fblur" x="-5%" y="-5%" width="110%" height="110%"><feGaussianBlur stdDeviation="4" /></filter>
            <linearGradient id="fbull" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="var(--color-bull)" stopOpacity=".22" /><stop offset="1" stopColor="var(--color-bull)" stopOpacity=".02" /></linearGradient>
            <linearGradient id="fbear" x1="0" x2="0" y1="1" y2="0"><stop offset="0" stopColor="var(--color-bear)" stopOpacity=".22" /><stop offset="1" stopColor="var(--color-bear)" stopOpacity=".02" /></linearGradient>
          </defs>
          {width > 0 && rows.length > 0 && (
            <>
              <path d={edge("bull")} fill="url(#fbull)" filter={fake.length ? "url(#fblur)" : undefined} />
              <path d={edge("bear")} fill="url(#fbear)" filter={fake.length ? "url(#fblur)" : undefined} />
            </>
          )}
          {levels.map((v) => (
            <g key={v}>
              <line x1={left} x2={now} y1={y(v)} y2={y(v)} className="stroke-sky-400/25" strokeDasharray="1 4" />
              <text x={left + 4} y={y(v) - 4} className="fill-muted">{percent(v)}</text>
            </g>
          ))}
          {HOURS.map(([label, i]) => <text key={label} x={x(i)} y={height - 3} textAnchor="middle" className="fill-muted">{label}</text>)}
          {fake.length > 0 && (
            <g filter="url(#fblur)" aria-hidden>
              {fake.map((g, i) => (
                <path key={i} d={line(g)} fill="none" strokeWidth={1.6} opacity={on ? 0.1 : 0.5} className={g.side === "bull" ? "stroke-bull" : "stroke-bear"} />
              ))}
            </g>
          )}
          <g filter="url(#fglow)">
            {rows.map((r) => (
              <path
                key={r.symbol} d={line(r)} fill="none" strokeWidth={0.9} opacity={on ? 0.12 : r.side ? 0.55 : 0.18}
                className={r.side === "bull" ? "stroke-bull" : r.side === "bear" ? "stroke-bear" : "stroke-muted"}
              />
            ))}
          </g>
          {indices.map((r) => (
            <g key={r.symbol}>
              <path d={line(r)} fill="none" strokeWidth={1.8} className="stroke-accent" />
              <text x={now - 6} y={y(r.fromOpen) - 5} textAnchor="end" className="fill-accent stroke-page" strokeWidth={3} paintOrder="stroke">{r.symbol}</text>
            </g>
          ))}
          {counts.map((n, i) => n > 0 && (
            <g key={i} className={(i + 0.5) / BINS < 0.5 ? "fill-bull" : "fill-bear"}>
              {[0.2, 0.5, 0.8].map((f) => (
                <rect key={f} x={now + 4} width={(n / most) * (BARS - 8)} y={((i + f) / BINS) * height} height={1} opacity={0.75} />
              ))}
            </g>
          ))}
          <g className="max-xl:hidden" fill="none" filter="url(#fglow)">
            {links.map(({ r, d }) => (
              <path
                key={r.symbol} d={d} opacity={on ? (on === r ? 1 : 0.12) : 0.45} strokeWidth={on === r ? 2 : 0.8}
                className={r.side === "bull" ? "stroke-bull" : "stroke-bear"}
              />
            ))}
          </g>
          <g className="motion-reduce:hidden" aria-hidden>
            {arrows.map(({ r, d }, i) => (
              <path
                key={r.symbol} d="M-6 -4L6 0L-6 4L-3 0Z" opacity={on && on !== r ? 0.15 : 1}
                className={r.side === "bull" ? "fill-bull" : "fill-bear"}
              >
                {/* Negative start times spread the arrows out from the first frame. */}
                <animateMotion path={d} dur={`${9 + (i % 5)}s`} begin={`${-((i * 1.7) % 13)}s`} rotate="auto" repeatCount="indefinite" />
              </path>
            ))}
          </g>
          <line x1={left} x2={now + BARS} y1={middle} y2={middle} className="stroke-ink/40" />
          {/* HUD brackets that gather each bundle where the lines arrive. */}
          {width > 0 && rows.length > 0 && (["bull", "bear"] as const).map((side) => {
            const far = reach(side);
            const near = side === "bull" ? middle - 6 : middle + 6;
            const bx = now + BARS - 2;
            return (
              <g key={side} className={side === "bull" ? "stroke-bull" : "stroke-bear"} fill="none" strokeWidth={1.2} filter="url(#fglow)">
                <path d={`M${bx - 6} ${far}H${bx}V${near}H${bx - 6}`} />
                <path d={`M${now} ${far}V${near}`} strokeDasharray="1 3" opacity={0.6} />
              </g>
            );
          })}
          {width > 0 && (
            <g filter="url(#fglow)">
              <circle cx={x(0)} cy={middle} r={6} className="fill-ink/20" />
              <circle cx={x(0)} cy={middle} r={3} className="fill-ink" />
            </g>
          )}
          {/* While the market is open the paths stop mid-chart, so mark where "now" is. */}
          {open && <line x1={now} x2={now} y1={0} y2={height - 14} className="stroke-ink/40" strokeDasharray="3 4" />}
          {on && (
            <>
              <g filter="url(#fglow)" className={on.side === "bear" ? "stroke-bear fill-bear" : on.side === "bull" ? "stroke-bull fill-bull" : "stroke-ink fill-ink"}>
                <path d={line(on)} fill="none" strokeWidth={2.6} />
                <circle cx={x(on.path.length - 1)} cy={y(on.fromOpen)} r={4} stroke="none" />
              </g>
              <text x={left + 8} y={18} className="fill-ink font-sans text-sm font-semibold">{on.symbol} <tspan className={on.fromOpen < 0 ? "fill-bear" : "fill-bull"}>{percent(on.fromOpen)}</tspan></text>
            </>
          )}
        </svg>
        {roomy && <div className="absolute inset-y-0 left-0 w-[112px]"><Sectors rows={rows} locked={!!ghosts} /></div>}
      </div>
      {!roomy && width > 0 && <div className="mt-4"><Sectors rows={rows} locked={!!ghosts} /></div>}
    </div>
  );
}

// Sectors ranked by average move. The Non-F&O stocks are not a sector, so they are left out (see extraOf).
export function sectorsOf(rows: Row[]) {
  return group(rows.filter((r) => r.sector !== NON_FNO));
}
const extraOf = (rows: Row[]) => group(rows.filter((r) => r.sector === NON_FNO))[0];

function group(rows: Row[]) {
  return Object.entries(Object.groupBy(rows, (r) => r.sector))
    .map(([name, list = []]) => ({
      name,
      stocks: [...list].sort((a, b) => b.fromOpen - a.fromOpen),
      average: list.reduce((sum, r) => sum + r.fromOpen, 0) / list.length,
    }))
    .sort((a, b) => b.average - a.average);
}

type SectorLine = { name: string; average: number; stocks: Pick<Row, "symbol" | "fromOpen">[] };

// Starter: the sectors of the stocks it can open are shown as they are; every other sector is listed with a
// made-up move, blurred, so the list is as long as on Pro.
const SECTOR_NAMES = [...new Set(INSTRUMENTS.filter((i) => !i.index && i.sector !== NON_FNO).map((i) => i.sector))];
const withLocked = (open: SectorLine[]) =>
  [
    ...open.map((s) => ({ s, locked: false })),
    ...SECTOR_NAMES.filter((name) => !open.some((s) => s.name === name)).map((name, i) => ({
      s: {
        name,
        average: (noise(i * 13 + 3) - 0.5) * 8,
        stocks: Array.from({ length: 3 + Math.floor(noise(i * 7 + 1) * 6) }, (_, k) => ({ symbol: `${name}-${k}`, fromOpen: noise(i * 17 + k) - 0.45 })),
      },
      locked: true,
    })),
  ].sort((a, b) => b.s.average - a.s.average);

// One segment per stock: how many in the sector are up and how many are down. A rail on the left
// runs green to red down the ranking.
function Sectors({ rows, locked }: { rows: Row[]; locked?: boolean }) {
  if (locked) {
    return (
      <ul
        className="relative flex h-full flex-col justify-around gap-px py-2 pl-3 pr-1 font-mono text-[9px] leading-[1.1] before:absolute before:inset-y-2 before:left-1 before:w-[2px] before:rounded-full before:bg-linear-to-b before:from-bull before:via-white/20 before:to-bear"
        aria-label="Sectors by average move (others locked on Starter)"
      >
        {withLocked(sectorsOf(rows)).map(({ s, locked }) => <SectorItem key={s.name} s={s} locked={locked} />)}
      </ul>
    );
  }
  const extra = extraOf(rows);
  return (
    <ul
      className="relative flex h-full flex-col justify-around gap-px py-2 pl-3 pr-1 font-mono text-[9px] leading-[1.1] before:absolute before:inset-y-2 before:left-1 before:w-[2px] before:rounded-full before:bg-linear-to-b before:from-bull before:via-white/20 before:to-bear before:shadow-[0_0_8px_rgba(255,255,255,.2)]"
      aria-label="Sectors by average move"
    >
      {sectorsOf(rows).map((s) => <SectorItem key={s.name} s={s} />)}
      {extra && <SectorItem s={extra} extra />}
    </ul>
  );
}

// The Non-F&O stocks come last, under a dashed line, so the sector ranking above is unchanged.
function SectorItem({ s, extra, locked }: { s: SectorLine; extra?: boolean; locked?: boolean }) {
  return (
    <li aria-hidden={locked || undefined} className={`relative ${extra ? "mt-1 border-t border-dashed border-white/15 pt-1.5" : ""} ${locked ? "select-none blur-[2.5px]" : ""}`}>
      <span className={`absolute -left-2 ${extra ? "top-[9px]" : "top-[3px]"} h-px w-1.5 ${s.average < 0 ? "bg-bear" : "bg-bull"}`} aria-hidden />
      <span className="flex justify-between gap-1 whitespace-nowrap">
        <span className="truncate uppercase tracking-wide text-ink/80">{s.name}</span>
        <span className={s.average < 0 ? "text-bear" : "text-bull"}>{percent(s.average)}</span>
      </span>
      <span className="mt-px flex h-[3px] gap-px" aria-hidden>
        {s.stocks.map((r) => <span key={r.symbol} className={`flex-1 ${r.fromOpen < 0 ? "bg-bear/80" : "bg-bull/80"}`} />)}
      </span>
    </li>
  );
}
