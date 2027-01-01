"use client";

import { useCallback, useState } from "react";
import type { AlertDay, MemberAlert } from "@/lib/member-alerts";

// The look of the alerts page, shared by the real one (MemberAlerts), the blurred one (LockedAlerts) and the
// loading screen. From 1024px wide it fills the window exactly, and the list is cut into pages that fit.

const clock = (ms: number) => new Date(ms).toLocaleTimeString("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" });
export const rateOf = (d: { held: number; broke: number }) => (d.held + d.broke ? `${Math.round((d.held / (d.held + d.broke)) * 100)}%` : "–");

const box = "rounded-xl border border-white/10 bg-white/[0.03]";

export function AlertLayout({ side, children }: { side: React.ReactNode; children: React.ReactNode }) {
  return (
    <main className="grid gap-3 p-3 lg:min-h-0 lg:flex-1 lg:grid-cols-[290px_minmax(0,1fr)]">
      <div className="flex min-w-0 flex-col gap-3 lg:min-h-0">{side}</div>
      <div className="flex min-w-0 flex-col gap-3 lg:min-h-0">{children}</div>
    </main>
  );
}

// 09:15 to 15:30 in India, as a place from 0 to 100.
const place = (ms: number) => Math.min(100, Math.max(0, ((Math.floor(ms / 60_000 + 330) % 1440) - 555) / 3.75));
const HOURS = [["09:15", 0], ["11:00", 28], ["13:00", 60], ["15:30", 100]] as const;
const TONE = { held: "bg-bull", broke: "bg-bear", open: "bg-white/40" };

// How the chosen day went: the success rate, and every alert at its time on the market day.
export function DaySummary({ label, day, all, alerts }: { label: string; day: AlertDay; all: AlertDay[]; alerts: MemberAlert[] }) {
  const sum = all.reduce((a, d) => ({ held: a.held + d.held, broke: a.broke + d.broke }), { held: 0, broke: 0 });
  const said = (d: { held: number; broke: number }) => (d.held + d.broke ? `${d.held} of ${d.held + d.broke} zones held` : "No zone has finished yet");
  return (
    <section aria-label="Results" className={`${box} grid shrink-0 grid-cols-2 gap-x-8 gap-y-4 p-4 xl:grid-cols-[auto_auto_minmax(0,1fr)]`}>
      <div>
        <h2 className="text-xs text-muted">Success rate, {label.toLowerCase()}</h2>
        <p className="font-display text-3xl font-bold leading-tight">{rateOf(day)}</p>
        <p className="text-xs text-muted">{said(day)}</p>
      </div>
      <div>
        <h2 className="text-xs text-muted">Success rate, last 30 days</h2>
        <p className="font-display text-3xl font-bold leading-tight text-muted">{rateOf(sum)}</p>
        <p className="text-xs text-muted">{said(sum)}</p>
      </div>
      <div className="min-w-0 col-span-2 xl:col-span-1">
        <div className="flex flex-wrap justify-between gap-x-4 text-xs text-muted">
          <h2>{day.alerts} alert{day.alerts === 1 ? "" : "s"} during the market day</h2>
          <p className="flex gap-3">
            {([["held", "Held"], ["broke", "Broke"], ["open", "Other"]] as const).map(([k, name]) => (
              <span key={k} className="flex items-center gap-1"><span aria-hidden className={`size-2 rounded-full ${TONE[k]}`} />{name}</span>
            ))}
          </p>
        </div>
        <div aria-hidden className="relative mx-1 mt-2 h-7 border-b border-white/20">
          {alerts.map((a) => (
            <span key={a.id} title={`${clock(a.at)} ${a.symbol}`} style={{ left: `${place(a.at)}%` }} className={`absolute bottom-0 h-5 w-1 -translate-x-1/2 rounded-t-sm ${TONE[a.result ?? "open"]}`} />
          ))}
        </div>
        <div aria-hidden className="relative mx-1 mt-1 h-4 text-[10px] text-muted">
          {HOURS.map(([t, at]) => <span key={t} style={{ left: `${at}%` }} className={`absolute ${at === 0 ? "" : at === 100 ? "-translate-x-full" : "-translate-x-1/2"}`}>{t}</span>)}
        </div>
      </div>
    </section>
  );
}

// What an alert means, in plain words.
const meaning = (a: MemberAlert) =>
  a.kind === "zone" ? (a.side === "bull" ? "Buyers stepped in here before. Watch for a move up." : "Sellers stepped in here before. Watch for a move down.")
    : a.side === "bull" ? "Price dipped below a recent low and came back. It may turn up." : "Price rose above a recent high and came back. It may turn down.";

const ROW = 54;
const COLS = "lg:grid-cols-[52px_130px_minmax(0,1fr)_180px_96px]";

export function AlertTable({ alerts, fresh, onPick, tools, empty, loading }: {
  alerts: MemberAlert[]; fresh?: Set<number>; onPick?: (symbol: string) => void; tools?: React.ReactNode; empty?: React.ReactNode; loading?: boolean;
}) {
  const [size, setSize] = useState(10);
  const [at, setAt] = useState(0);
  // As many rows as the window has room for; 10 on small screens, where the page scrolls.
  const area = useCallback((el: HTMLDivElement | null) => {
    if (!el) return;
    const watch = new ResizeObserver(() => setSize(matchMedia("(min-width: 1024px)").matches ? Math.max(3, Math.floor(el.clientHeight / ROW)) : 10));
    watch.observe(el);
    return () => watch.disconnect();
  }, []);
  const pages = Math.max(1, Math.ceil(alerts.length / size));
  const page = Math.min(at, pages - 1);
  const from = page * size;
  return (
    <section aria-label="Alerts" className={`${box} flex flex-col overflow-hidden lg:min-h-0 lg:flex-1`}>
      {tools && <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-white/10 px-3 py-2">{tools}</div>}
      <div aria-hidden className={`hidden shrink-0 gap-3 border-b border-white/10 px-4 py-1.5 text-xs text-muted lg:grid ${COLS}`}>
        <span>Time</span><span>Stock</span><span>What happened</span><span>Stock today</span><span>Result</span>
      </div>
      <div ref={area} className="lg:min-h-0 lg:flex-1 lg:overflow-y-auto [scrollbar-width:thin]">
        {loading ? <RowSkeletons count={size} /> : alerts.length ? (
          <ul>
            {alerts.slice(from, from + size).map((a) => (
              <li key={a.id} className="border-b border-white/5">
                <button onClick={() => onPick?.(a.symbol)} title="Open the chart"
                  className={`grid w-full cursor-pointer grid-cols-[44px_minmax(0,1fr)_auto] items-center gap-x-3 px-4 text-left text-sm transition-colors hover:bg-white/[0.06] focus-visible:-outline-offset-2 max-lg:py-2.5 lg:h-[54px] ${COLS} ${fresh?.has(a.id) ? "bg-accent/[0.08]" : ""}`}>
                  <time dateTime={new Date(a.at).toISOString()} className="text-muted">{clock(a.at)}</time>
                  <span className="flex min-w-0 items-center gap-2">
                    <span role="img" aria-label={a.side === "bull" ? "Up" : "Down"} className={a.side === "bull" ? "text-bull" : "text-bear"}>{a.side === "bull" ? "▲" : "▼"}</span>
                    <b className="truncate">{a.symbol}</b>
                    {fresh?.has(a.id) && <span className="rounded bg-accent px-1.5 text-[10px] font-semibold text-page">New</span>}
                  </span>
                  <span className="min-w-0 max-lg:order-last max-lg:col-span-2 max-lg:col-start-2 max-lg:mt-0.5">
                    <span className="block first-letter:uppercase lg:truncate">{a.text}</span>
                    <span className="block text-xs text-muted lg:truncate">{meaning(a)}</span>
                  </span>
                  <span className="truncate text-xs text-muted max-lg:hidden">{a.detail.replace(" today", "")}</span>
                  <Result alert={a} />
                </button>
              </li>
            ))}
          </ul>
        ) : <div className="grid min-h-60 place-items-center p-6 text-center lg:h-full lg:min-h-0">{empty}</div>}
      </div>
      {!loading && alerts.length > 0 && (
        <nav aria-label="Pages of alerts" className="flex shrink-0 items-center justify-between gap-3 border-t border-white/10 px-4 py-2 text-xs text-muted">
          <span>{from + 1} to {Math.min(from + size, alerts.length)} of {alerts.length}</span>
          <span className="flex items-center gap-2">
            <button disabled={!page} onClick={() => setAt(page - 1)} className="btn-quiet text-ink disabled:cursor-default disabled:opacity-35">Previous</button>
            <span>Page {page + 1} of {pages}</span>
            <button disabled={page >= pages - 1} onClick={() => setAt(page + 1)} className="btn-quiet text-ink disabled:cursor-default disabled:opacity-35">Next</button>
          </span>
        </nav>
      )}
    </section>
  );
}

function Result({ alert: a }: { alert: MemberAlert }) {
  if (a.kind === "sweep") return <span className="text-xs text-muted max-lg:hidden">Not rated</span>;
  if (!a.result) return <span className="text-xs text-muted">Waiting</span>;
  return <span className={`w-fit rounded-md px-2 py-0.5 text-xs font-semibold ${a.result === "held" ? "bg-bull/15 text-bull" : "bg-bear/15 text-[#ff7b7a]"}`}>{a.result === "held" ? "✓ Held" : "✕ Broke"}</span>;
}

// Each row starts a little later, so the wait reads from top to bottom.
function RowSkeletons({ count }: { count: number }) {
  return (
    <div>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} style={{ opacity: Math.max(0.2, 1 - i * 0.08) }} className={`grid h-[54px] grid-cols-[44px_minmax(0,1fr)_60px] items-center gap-x-3 border-b border-white/5 px-4 ${COLS}`}>
          <span className="skeleton h-3.5 w-9" />
          <span className="skeleton h-4 w-24" />
          <span className="space-y-1.5 max-lg:hidden"><span className="skeleton block h-3.5 w-3/5" /><span className="skeleton block h-2.5 w-2/5" /></span>
          <span className="skeleton h-3 w-28 max-lg:hidden" />
          <span className="skeleton h-5 w-14" />
        </div>
      ))}
    </div>
  );
}

// The whole page while it loads, in the shape it will have.
export function AlertsLoading() {
  return (
    <div role="status" className="contents">
      <span className="sr-only">Loading your alerts</span>
      <AlertLayout side={<>
        <div className={`${box} space-y-3 p-4`}>
          <div className="skeleton h-4 w-24" />
          <div className="flex flex-wrap gap-2">{[16, 20, 14, 18, 22].map((w) => <div key={w} style={{ width: `${w * 4}px` }} className="skeleton h-7 rounded-full" />)}</div>
          <div className="skeleton h-9" />
        </div>
        <div className={`${box} h-[74px] p-4`}><div className="skeleton h-4 w-28" /><div className="skeleton mt-2 h-3 w-44" /></div>
        <div className={`${box} space-y-3 p-4 max-lg:hidden lg:flex-1`}>{[0, 1, 2, 3].map((i) => <div key={i} style={{ opacity: 1 - i * 0.2 }} className="skeleton h-9" />)}</div>
      </>}>
        <div className={`${box} grid shrink-0 gap-8 p-4 sm:grid-cols-[130px_130px_minmax(0,1fr)]`}>
          {[0, 1].map((i) => <div key={i} className="space-y-2"><div className="skeleton h-3 w-28" /><div className="skeleton h-8 w-20" /><div className="skeleton h-3 w-24" /></div>)}
          <div className="flex h-[74px] items-end gap-2 border-b border-white/15 max-sm:hidden">{[40, 65, 30, 80, 50, 70, 35, 60].map((h, i) => <div key={i} style={{ height: `${h}%` }} className="skeleton w-1.5 flex-none rounded-b-none [margin-inline:auto]" />)}</div>
        </div>
        <AlertTable alerts={[]} loading />
      </AlertLayout>
    </div>
  );
}
