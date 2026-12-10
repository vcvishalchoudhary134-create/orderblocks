"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

// The Trader Reset Kit keeps its data in this browser under one key. Home reads the same record, so the
// numbers here always match the kit's own dashboard.
const KEY = "trk2027";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

type Trade = {
  demo?: boolean;
  date: string;
  sym: string;
  dir: number;
  qty: number;
  mult?: number;
  entry: number;
  exit: number | null;
  fees?: number;
  plan?: boolean;
  strat?: string;
  ccy?: string;
  fx?: number;
};
type Kit = { demo?: boolean; set?: { cap?: number }; trades?: Trade[]; capital?: { date: string; kind: string; amt: number }[] };

// The kit's own sum: (exit − entry) × units × direction, less charges.
const net = (t: Trade) => (t.exit! - t.entry) * t.qty * (t.mult || 1) * t.dir * (t.ccy && t.ccy !== "INR" ? t.fx || 1 : 1) - (t.fees || 0);
const rupees = (n: number) => `${n < 0 ? "−" : ""}₹${Math.abs(Math.round(n)).toLocaleString("en-IN")}`;

const TABS = ["Dashboard", "Analytics", "Monthly report"] as const;

export default function TradingRecord() {
  const [kit, setKit] = useState<Kit | null | undefined>(undefined);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Dashboard");
  useEffect(() => {
    const read = () => {
      try {
        const raw = localStorage.getItem(KEY);
        setKit(raw ? JSON.parse(raw) : null);
      } catch {
        setKit(null);
      }
    };
    read();
    addEventListener("storage", read);
    addEventListener("focus", read);
    return () => {
      removeEventListener("storage", read);
      removeEventListener("focus", read);
    };
  }, []);

  if (kit === undefined) return <div className="glass h-80 animate-pulse rounded-2xl border" />;
  const all = kit?.trades ?? [];
  // Like the kit: once you log a real trade, the sample trades stop counting.
  const real = all.some((t) => !t.demo);
  const trades = (real ? all.filter((t) => !t.demo) : all).filter((t) => t.exit != null).sort((a, b) => (a.date < b.date ? -1 : 1));
  const demo = !real && trades.length > 0;

  if (!trades.length)
    return (
      <div className="glass flex flex-col items-center gap-3 rounded-2xl border px-6 py-12 text-center">
        <p className="text-lg font-semibold">No trades logged yet</p>
        <p className="max-w-sm text-sm text-muted">Log your trades in the Trader Reset Kit and your win rate, P&amp;L and equity curve show up here.</p>
        <Link href="/app/journal" className="btn mt-2 px-5 py-2 text-sm">Open the journal</Link>
      </div>
    );

  const nets = trades.map(net);
  const wins = nets.filter((n) => n >= 0.005);
  const losses = nets.filter((n) => n <= -0.005);
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  const total = sum(nets);
  const winRate = (wins.length / trades.length) * 100;
  const adherence = (trades.filter((t) => t.plan).length / trades.length) * 100;
  const profitFactor = losses.length ? sum(wins) / -sum(losses) : null;

  // Per month, by trade date: trades, wins, net and how many followed the plan.
  const byMonth = new Map<string, { n: number; w: number; v: number; plan: number }>();
  trades.forEach((t, i) => {
    const m = byMonth.get(t.date.slice(0, 7)) ?? { n: 0, w: 0, v: 0, plan: 0 };
    m.n++;
    m.v += nets[i];
    if (nets[i] >= 0.005) m.w++;
    if (t.plan) m.plan++;
    byMonth.set(t.date.slice(0, 7), m);
  });
  const report = [...byMonth].map(([q, m]) => ({ ...m, label: `${MONTHS[+q.slice(5) - 1]} ${q.slice(2, 4)}` }));
  const months = report.slice(-6);

  // Largest fall from a running peak of cumulative net P&L.
  let run = 0;
  let peak = 0;
  let drawdown = 0;
  for (const n of nets) {
    run += n;
    peak = Math.max(peak, run);
    drawdown = Math.max(drawdown, peak - run);
  }
  const charges = sum(trades.map((t) => t.fees || 0));
  const byStrategy = Object.entries(Object.groupBy(trades.map((t, i) => ({ t, n: nets[i] })), ({ t }) => t.strat || "(No strategy)"))
    .map(([name, list = []]) => ({ name, n: list.length, w: list.filter((x) => x.n >= 0.005).length, v: sum(list.map((x) => x.n)) }))
    .sort((a, b) => b.v - a.v);

  const cap = Number(kit?.set?.cap ?? 100000);
  const events = [
    ...trades.map((t, i) => [t.date, nets[i]] as const),
    ...(kit?.capital ?? []).map((c) => [c.date, c.kind === "Deposit" ? c.amt : -c.amt] as const),
  ].sort((a, b) => (a[0] < b[0] ? -1 : 1));
  const equity = events.reduce<number[]>((acc, [, v]) => [...acc, acc.at(-1)! + v], [cap]);

  const kpis: [string, string, string, string?][] = [
    ["Total trades", String(trades.length), "closed trades"],
    ["Win rate", `${winRate.toFixed(1)}%`, `${wins.length} wins · ${losses.length} losses`, winRate >= 50 ? "text-bull" : "text-bear"],
    ["Net P&L", rupees(total), "after charges", total >= 0 ? "text-bull" : "text-bear"],
    ["Rule adherence", `${adherence.toFixed(0)}%`, "trades that followed your plan", adherence >= 80 ? "text-bull" : "text-amber-300"],
  ];

  const stats: [string, string, string?][] = [
    ["Gross profit", rupees(sum(wins)), "text-bull"],
    ["Gross loss", rupees(sum(losses)), "text-bear"],
    ["Expectancy / trade", rupees(total / trades.length), total >= 0 ? "text-bull" : "text-bear"],
    ["Max drawdown", rupees(-drawdown), "text-bear"],
    ["Profit factor", profitFactor !== null ? profitFactor.toFixed(2) : "–"],
    ["Average win", wins.length ? rupees(sum(wins) / wins.length) : "–", "text-bull"],
    ["Average loss", losses.length ? rupees(sum(losses) / losses.length) : "–", "text-bear"],
    ["Charges paid", rupees(charges)],
    ["Before charges", rupees(total + charges), total + charges >= 0 ? "text-bull" : "text-bear"],
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
      <div role="tablist" aria-label="Trading record" className="flex w-fit rounded-lg border border-white/10 bg-white/[0.03] p-0.5 text-sm">
        {TABS.map((t) => (
          <button
            key={t} role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
            className="cursor-pointer rounded-md px-3.5 py-1.5 text-muted transition hover:text-ink aria-selected:bg-white/10 aria-selected:font-semibold aria-selected:text-ink"
          >
            {t}
          </button>
        ))}
      </div>
      {demo && <span title="The kit's example trades. They are replaced when you log your first trade." className="rounded-full border border-white/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-muted">Demo trades</span>}
      </div>
      {tab === "Dashboard" && (<>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {kpis.map(([label, value, note, tone]) => (
          <div key={label} className="glass rounded-2xl border p-4">
            <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">{label}</p>
            <p className={`mt-1 font-mono text-3xl font-semibold ${tone ?? "text-ink"}`}>{value}</p>
            <p className="mt-1 text-xs text-muted">{note}</p>
          </div>
        ))}
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        <Panel title="Monthly performance">
          <Bars months={months} />
        </Panel>
        <Panel title="Equity curve" note={`${rupees(equity[0])} → ${rupees(equity.at(-1)!)}`}>
          <Equity points={equity} />
        </Panel>
      </div>
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.3fr)]">
        <Panel title="Win / loss">
          <div className="flex items-center gap-5">
            <Donut win={wins.length} loss={losses.length} even={trades.length - wins.length - losses.length} />
            <dl className="grid flex-1 grid-cols-2 gap-x-3 gap-y-1.5 text-sm">
              {[
                ["Average win", wins.length ? rupees(sum(wins) / wins.length) : "–", "text-bull"],
                ["Average loss", losses.length ? rupees(sum(losses) / losses.length) : "–", "text-bear"],
                ["Profit factor", profitFactor !== null ? profitFactor.toFixed(2) : "–", ""],
                ["Breakeven", String(trades.length - wins.length - losses.length), ""],
              ].map(([k, v, tone]) => (
                <div key={k} className="contents">
                  <dt className="text-muted">{k}</dt>
                  <dd className={`text-right font-mono ${tone}`}>{v}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Panel>
        <Panel title="Recent trades" link>
          <table className="w-full text-sm">
            <thead>
              <tr className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                <th className="pb-2 text-left font-normal">Date</th>
                <th className="pb-2 text-left font-normal">Symbol</th>
                <th className="pb-2 text-left font-normal">Side</th>
                <th className="pb-2 text-right font-normal">Net P&amp;L</th>
                <th className="pb-2 text-right font-normal">Plan</th>
              </tr>
            </thead>
            <tbody>
              {trades.slice(-5).reverse().map((t, i) => {
                const n = nets[trades.length - 1 - i];
                return (
                  <tr key={`${t.date}${t.sym}${i}`} className="border-t border-white/[0.06]">
                    <td className="py-2 font-mono text-xs text-muted">{t.date}</td>
                    <td className="py-2 font-semibold">{t.sym}</td>
                    <td className="py-2">
                      <span className={`rounded-[3px] px-1.5 font-mono text-[10px] font-bold ${t.dir > 0 ? "bg-bull/15 text-bull" : "bg-bear/15 text-bear"}`}>{t.dir > 0 ? "LONG" : "SHORT"}</span>
                    </td>
                    <td className={`py-2 text-right font-mono ${n >= 0 ? "text-bull" : "text-bear"}`}>{rupees(n)}</td>
                    <td className="py-2 text-right">{t.plan ? <span className="text-bull">✓</span> : <span className="text-bear">✕</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Panel>
      </div>
      </>)}

      {tab === "Analytics" && (
        <>
          {trades.length < 30 && (
            <p className="text-xs text-muted">Based on only {trades.length} closed trades. Small samples swing a lot, so read these as a record of what happened, not a forecast.</p>
          )}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {stats.map(([label, value, tone]) => (
              <div key={label} className="glass rounded-xl border px-4 py-3">
                <p className="font-mono text-[10px] uppercase tracking-[0.16em] text-muted">{label}</p>
                <p className={`mt-0.5 font-mono text-xl font-semibold ${tone ?? "text-ink"}`}>{value}</p>
              </div>
            ))}
          </div>
          <div className="grid gap-3 lg:grid-cols-2">
            <Panel title="Net P&L per trade">
              <Histogram nets={nets} />
            </Panel>
            <Panel title="By strategy">
              <Table
                head={["Strategy", "Trades", "Win rate", "Net P&L"]}
                rows={byStrategy.map((g) => [g.name, String(g.n), `${Math.round((g.w / g.n) * 100)}%`, <span key="v" className={g.v >= 0 ? "text-bull" : "text-bear"}>{rupees(g.v)}</span>])}
              />
            </Panel>
          </div>
        </>
      )}

      {tab === "Monthly report" && (
        <Panel title="Month by month">
          <Table
            head={["Month", "Trades", "Win rate", "Net P&L", "Rule adherence"]}
            rows={[...report].reverse().map((m) => [
              m.label,
              String(m.n),
              `${Math.round((m.w / m.n) * 100)}%`,
              <span key="v" className={m.v >= 0 ? "text-bull" : "text-bear"}>{rupees(m.v)}</span>,
              <span key="a" className="inline-flex items-center gap-2">
                <span className="h-1.5 w-16 overflow-hidden rounded-full bg-white/10"><span className="block h-full bg-accent" style={{ width: `${(m.plan / m.n) * 100}%` }} /></span>
                {Math.round((m.plan / m.n) * 100)}%
              </span>,
            ])}
          />
        </Panel>
      )}
    </div>
  );
}

function Table({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return (
    <table className="w-full text-sm">
      <thead>
        <tr className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
          {head.map((h, i) => <th key={h} className={`pb-2 font-normal ${i ? "text-right" : "text-left"}`}>{h}</th>)}
        </tr>
      </thead>
      <tbody>
        {rows.map((r, i) => (
          <tr key={i} className="border-t border-white/[0.06]">
            {r.map((c, j) => <td key={j} className={`py-2 ${j ? "text-right font-mono" : "font-semibold"}`}>{c}</td>)}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

// How many trades landed in each band of net P&L. Losses red, the rest green.
function Histogram({ nets }: { nets: number[] }) {
  const BINS = 12;
  const lo = Math.min(...nets);
  const hi = Math.max(...nets);
  const size = (hi - lo) / BINS || 1;
  const counts = Array.from({ length: BINS }, (_, i) => nets.filter((n) => Math.min(BINS - 1, Math.floor((n - lo) / size)) === i).length);
  const most = Math.max(1, ...counts);
  return (
    <div>
      <div className="flex h-40 items-end gap-1">
        {counts.map((c, i) => {
          const from = lo + i * size;
          return (
            <div key={i} className="group relative flex h-full flex-1 flex-col justify-end" title={`${rupees(from)} to ${rupees(from + size)}: ${c} trades`}>
              {c > 0 && <span className="mb-0.5 text-center font-mono text-[10px] text-muted">{c}</span>}
              <span
                className={`rounded-t-[3px] group-hover:brightness-125 ${from + size / 2 < 0 ? "bg-bear shadow-[0_0_12px_-4px_var(--bear)]" : "bg-bull shadow-[0_0_12px_-4px_var(--bull)]"}`}
                style={{ height: `${(c / most) * 85}%` }}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-1 flex justify-between font-mono text-[10px] text-muted">
        <span>{rupees(lo)}</span>
        <span>{rupees((lo + hi) / 2)}</span>
        <span>{rupees(hi)}</span>
      </div>
    </div>
  );
}

function Panel({ title, note, link, children }: { title: string; note?: string; link?: boolean; children: React.ReactNode }) {
  return (
    <section className="glass rounded-2xl border p-4">
      <h3 className="mb-3 flex items-center gap-2 text-sm font-semibold">
        {title}
        {note && <span className="ml-auto font-mono text-xs font-normal text-muted">{note}</span>}
        {link && <Link href="/app/journal" className="ml-auto text-xs font-normal text-muted hover:text-ink">All trades →</Link>}
      </h3>
      {children}
    </section>
  );
}

// Profit months rise in green and loss months hang down in red from the zero line.
function Bars({ months }: { months: { label: string; v: number }[] }) {
  const most = Math.max(1, ...months.map((m) => Math.abs(m.v)));
  return (
    <div className="flex h-48 gap-3">
      {months.map((m) => {
        const up = m.v >= 0;
        const h = (Math.abs(m.v) / most) * 42;
        return (
          <div key={m.label} className="group relative flex flex-1 flex-col items-center">
            <div className="relative w-full flex-1">
              <span className="absolute inset-x-0 top-1/2 border-t border-white/15" />
              <span
                className={`absolute inset-x-[15%] rounded-[3px] transition-[filter] group-hover:brightness-125 ${up ? "bg-linear-to-t from-bull/40 to-bull shadow-[0_0_18px_-4px_var(--bull)]" : "bg-linear-to-b from-bear/40 to-bear shadow-[0_0_18px_-4px_var(--bear)]"}`}
                style={up ? { bottom: "50%", height: `${h}%` } : { top: "50%", height: `${h}%` }}
              />
              <span
                className={`absolute inset-x-0 text-center font-mono text-[10px] ${up ? "text-bull" : "text-bear"}`}
                style={up ? { bottom: `calc(50% + ${h}% + 2px)` } : { top: `calc(50% + ${h}% + 2px)` }}
              >
                {rupees(m.v)}
              </span>
            </div>
            <span className="mt-1 font-mono text-[10px] text-muted">{m.label}</span>
          </div>
        );
      })}
    </div>
  );
}

function Equity({ points }: { points: number[] }) {
  const lo = Math.min(...points);
  const hi = Math.max(...points);
  const x = (i: number) => (i / Math.max(1, points.length - 1)) * 100;
  const y = (v: number) => 6 + (1 - (v - lo) / (hi - lo || 1)) * 88;
  const d = points.map((v, i) => `${i ? "L" : "M"}${x(i)} ${y(v)}`).join("");
  const up = points.at(-1)! >= points[0];
  const color = up ? "var(--color-bull)" : "var(--color-bear)";
  return (
    <div className="relative h-48">
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-label="Equity curve" role="img">
        <defs>
          <linearGradient id="eq" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={color} stopOpacity=".35" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient>
          <filter id="eqg" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="1.5" result="b" /><feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge></filter>
        </defs>
        <line x1={0} x2={100} y1={y(points[0])} y2={y(points[0])} strokeDasharray="2 3" className="stroke-white/20" vectorEffect="non-scaling-stroke" />
        <path d={`${d}L100 100L0 100Z`} fill="url(#eq)" />
        <path d={d} fill="none" stroke={color} strokeWidth={2} filter="url(#eqg)" vectorEffect="non-scaling-stroke" />
        <path d={d} pathLength={100} fill="none" stroke={color} strokeWidth={3.5} strokeLinecap="round" filter="url(#eqg)" vectorEffect="non-scaling-stroke" className="animate-travel" />
      </svg>
      <span className="absolute size-2.5 -translate-1/2 rounded-full border-2 border-page" style={{ left: "100%", top: `${y(points.at(-1)!)}%`, background: color, boxShadow: `0 0 10px ${color}` }} />
    </div>
  );
}

function Donut({ win, loss, even }: { win: number; loss: number; even: number }) {
  const total = win + loss + even || 1;
  const r = 15.9;
  const arc = (share: number, offset: number, className: string) => (
    <circle cx="18" cy="18" r={r} fill="none" strokeWidth="3.4" className={className} strokeDasharray={`${share * 100} ${100 - share * 100}`} strokeDashoffset={25 - offset * 100} pathLength={100} />
  );
  return (
    <div className="relative size-32 shrink-0">
      <svg viewBox="0 0 36 36" className="size-full drop-shadow-[0_0_10px_rgba(0,0,0,.5)]">
        <circle cx="18" cy="18" r={r} fill="none" strokeWidth="3.4" className="stroke-white/10" />
        {arc(win / total, 0, "stroke-bull")}
        {arc(loss / total, win / total, "stroke-bear")}
      </svg>
      <span className="absolute inset-0 grid place-items-center text-center">
        <span>
          <b className="block font-mono text-2xl">{Math.round((win / total) * 100)}%</b>
          <span className="text-[10px] uppercase tracking-wider text-muted">wins</span>
        </span>
      </span>
    </div>
  );
}
