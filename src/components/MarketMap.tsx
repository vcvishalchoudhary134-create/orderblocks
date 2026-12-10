"use client";

import type { Row } from "@/lib/feed";
import { NON_FNO } from "@/lib/universe";
import { percent } from "@/lib/format";
import { useWidth } from "./useWidth";

const CELL = 6;

// Every stock as a dot, placed by its move from today's open. Risers stack up, fallers stack down.
export default function MarketMap({ rows, active, onHover, onPick }: {
  rows: Row[];
  active: string | null;
  onHover: (symbol: string | null) => void;
  onPick: (symbol: string) => void;
}) {
  const [ref, width] = useWidth<HTMLDivElement>();
  // The scale follows the F&O stocks only: a Non-F&O stock that moves a lot sits at the edge instead of stretching it.
  const limit = Math.max(1, Math.ceil(Math.max(0, ...rows.filter((r) => r.sector !== NON_FNO).map((r) => Math.abs(r.fromOpen)))));
  const half = Math.max(1, Math.floor((width - CELL) / 2 / CELL));
  const stacks = new Map<string, number>();
  const dots = [...rows]
    .sort((a, b) => a.fromOpen - b.fromOpen)
    .map((r) => {
      const up = r.fromOpen >= 0;
      // Square-root scale: most stocks sit near zero and need the room.
      const column = Math.round(Math.sign(r.fromOpen) * Math.sqrt(Math.min(1, Math.abs(r.fromOpen) / limit)) * half);
      const key = `${up}${column}`;
      const level = stacks.get(key) ?? 0;
      stacks.set(key, level + 1);
      return { r, column, up, level };
    });
  const tallest = (up: boolean) => Math.max(2, ...dots.filter((d) => d.up === up).map((d) => d.level + 1));
  const base = tallest(true) * CELL + 2;
  const height = base + tallest(false) * CELL + 4;

  return (
    <div ref={ref}>
      <svg width={width} height={height} className="block text-[11px]" role="group" aria-label="Every stock by its move from today's open">
        <line x1={0} x2={width} y1={base} y2={base} className="stroke-line" />
        <text x={0} y={base - 5} className="fill-muted">{percent(-limit)}</text>
        <text x={width} y={base - 5} textAnchor="end" className="fill-muted">{percent(limit)}</text>
        {dots.map(({ r, column, up, level }) => {
          const cx = width / 2 + column * CELL;
          const cy = base + (up ? -1 : 1) * (level + 0.6) * CELL;
          const on = r.symbol === active;
          return (
            <g key={r.symbol} className="cursor-pointer" onPointerEnter={() => onHover(r.symbol)} onPointerLeave={() => onHover(null)} onClick={() => onPick(r.symbol)}>
              <rect x={cx - CELL / 2} y={cy - CELL / 2} width={CELL} height={CELL} fill="transparent" />
              <circle
                cx={cx} cy={cy} r={on ? 4.5 : 2.5} strokeWidth={2}
                className={`${r.side === "bull" ? "fill-bull" : r.side === "bear" ? "fill-bear" : "fill-muted/50"} ${on ? "stroke-ink" : "stroke-none"}`}
              />
            </g>
          );
        })}
      </svg>
    </div>
  );
}
