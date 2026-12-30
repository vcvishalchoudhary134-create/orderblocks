"use client";

import { useEffect, useState } from "react";
import type { UsageMeter, UsageReport } from "@/lib/usage-limits";

// Database and Vercel free-plan usage at the top of every admin page (src/lib/usage-limits.ts). The colour shows where
// a meter ends up by the reset, not only how full it is now. Click for details. Desktop alerts are optional.

const SHORT: Record<UsageMeter["key"], string> = { dbSpace: "DB space", vercelRequests: "Site", vercelFunctions: "Server", vercelTraffic: "Data" };
const LEVELS = [100, 95, 75, 50];
const EVERY = 10 * 60_000;

function tone(m: UsageMeter) {
  const ends = m.projectedPercent ?? m.percent;
  if (m.runsOutAt !== null || m.percent >= 95) return { bar: "bg-bear", text: "text-bear" };
  if (m.percent >= 75 || ends >= 80) return { bar: "bg-orange-400", text: "text-orange-300" };
  if (m.percent >= 50 || ends >= 50) return { bar: "bg-amber-300", text: "text-amber-300" };
  return { bar: "bg-bull", text: "text-bull" };
}

const number = (n: number) => (n >= 1_000_000 ? `${+(n / 1_000_000).toFixed(2)}M` : n >= 10_000 ? `${Math.round(n / 1000)}K` : n.toLocaleString("en-IN"));
const day = (ms: number) => new Date(ms).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" });
const usedText = (m: UsageMeter) => `${number(m.used)} of ${number(m.limit)}${m.unit && ` ${m.unit}`} (${m.percent}%)`;
function paceText(m: UsageMeter) {
  if (m.percent >= 100) return "Limit reached.";
  if (m.runsOutAt) return `At this pace it runs out on ${day(m.runsOutAt)}.`;
  return m.projectedPercent === null ? "" : `On pace for ${m.projectedPercent}% by ${day(m.periodEnd)}.`;
}

// Once per level per month, remembered in this browser.
function notify(meters: UsageMeter[]) {
  if (typeof Notification === "undefined" || Notification.permission !== "granted") return;
  for (const m of meters) {
    const level = LEVELS.find((l) => m.percent >= l);
    const key = `ob-usage:${m.key}:${new Date(m.periodStart).toISOString().slice(0, 7)}`;
    if (!level || Number(localStorage.getItem(key)) >= level) continue;
    localStorage.setItem(key, String(level));
    new Notification(`OrderBlocks: ${m.label} at ${Math.round(m.percent)}%`, { body: `${usedText(m)}. ${paceText(m)}`, tag: key });
  }
}

async function ask(fresh = false): Promise<UsageReport | null> {
  const res = await fetch(`/api/admin/usage-limits${fresh ? "?fresh=1" : ""}`).catch(() => null);
  return res?.ok ? res.json().catch(() => null) : null;
}

function Bar({ m, className }: { m: UsageMeter; className: string }) {
  const { bar } = tone(m);
  const pace = Math.min(100, Math.max(m.percent, m.projectedPercent ?? 0));
  return (
    <span className={`relative block overflow-hidden rounded-full bg-white/10 ${className}`}>
      <span className={`absolute inset-y-0 left-0 opacity-30 ${bar}`} style={{ width: `${pace}%` }} />
      <span className={`absolute inset-y-0 left-0 ${bar}`} style={{ width: `${Math.min(100, Math.max(1, m.percent))}%` }} />
    </span>
  );
}

export default function UsageLimitsBar() {
  const [report, setReport] = useState<UsageReport | null>(null);
  const [failed, setFailed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [alerts, setAlerts] = useState(() => (typeof Notification === "undefined" ? "unsupported" : Notification.permission));

  const show = (next: UsageReport | null) => {
    setFailed(!next);
    if (!next) return;
    setReport(next);
    notify(next.meters);
  };

  useEffect(() => {
    let stopped = false;
    const load = () => void ask().then((next) => !stopped && show(next));
    load();
    // Only while the tab is visible: the monitor should not use up what it watches.
    const timer = setInterval(() => !document.hidden && load(), EVERY);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, []);

  const refresh = async () => {
    setLoading(true);
    show(await ask(true));
    setLoading(false);
  };

  if (!report)
    return <div className="panel mb-4 px-3 py-2 text-xs text-muted">{failed ? "Could not load the plan limits." : "Checking the plan limits…"}</div>;

  return (
    <section aria-label="Plan limits" className="mb-4">
      <button type="button" onClick={() => setOpen(!open)} aria-expanded={open}
        className={`panel flex w-full cursor-pointer flex-wrap items-center gap-x-5 gap-y-2 px-3 py-2 text-left text-xs ${report.warnings.length ? "border-orange-400/50" : ""}`}>
        {report.meters.map((m) => (
          <span key={m.key} title={`${m.label}: ${usedText(m)}. ${paceText(m)}`} className="flex min-w-32 flex-1 items-center gap-2">
            <span className="whitespace-nowrap text-muted">{SHORT[m.key]}</span>
            <Bar m={m} className="h-1.5 flex-1" />
            <span className={`font-mono font-semibold ${tone(m).text}`}>{Math.round(m.percent)}%</span>
          </span>
        ))}
        {report.missing.length > 0 && <span className="text-amber-300">Add {report.missing.join(", ")} to see Vercel</span>}
        {report.errors.length > 0 && <span className="text-bear">Check failed</span>}
        <span aria-hidden className="text-muted">{open ? "▴" : "▾"}</span>
      </button>
      {report.warnings.length > 0 && !open && (
        <p className="mt-1 rounded-lg bg-orange-400/10 px-3 py-1.5 text-xs text-orange-300">
          {report.warnings[0]}{report.warnings.length > 1 && ` (+${report.warnings.length - 1} more)`}
        </p>
      )}
      {open && (
        <div className="panel mt-2 p-4">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="font-semibold">Plan limits this month</h2>
            <button type="button" onClick={() => void refresh()} disabled={loading} className="btn-quiet text-xs">{loading ? "Checking…" : "Refresh"}</button>
          </div>
          {report.warnings.map((w) => <p key={w} className="mb-2 text-xs text-orange-300">{w}</p>)}
          {report.errors.map((e) => <p key={e} className="mb-2 text-xs text-bear">{e}</p>)}
          <ul className="space-y-4">
            {report.meters.map((m) => (
              <li key={m.key}>
                <div className="flex flex-wrap justify-between gap-2 text-sm">
                  <span className="font-medium">{m.label}</span>
                  <span className={`font-mono ${tone(m).text}`}>{usedText(m)}</span>
                </div>
                <Bar m={m} className="mt-1.5 h-2" />
                <p className="mt-1 text-xs text-muted">{paceText(m)} {m.help}</p>
              </li>
            ))}
          </ul>
          {report.missing.length > 0 && (
            <p className="mt-4 text-xs text-amber-300">
              Vercel is not connected. Create a token under Vercel → Account Settings → Tokens, in the account that hosts this site, and save it as VERCEL_TOKEN.
            </p>
          )}
          <p className="mt-4 text-xs text-muted">
            Not shown, because neither service gives it out: Vercel server CPU time (4 hours a month free) and Supabase data out (5 GB a month free). Check them on the{" "}
            <a className="underline hover:text-ink" href="https://vercel.com/dashboard/usage" target="_blank" rel="noreferrer">Vercel</a> and{" "}
            <a className="underline hover:text-ink" href="https://supabase.com/dashboard/org/_/usage" target="_blank" rel="noreferrer">Supabase</a> usage pages.
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-3 text-xs text-muted">
            <span>Faint bar: where it ends up by the reset. Checked {new Date(report.checkedAt).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" })}, every 10 minutes.</span>
            {alerts === "default" && (
              <button type="button" className="btn-quiet text-xs" onClick={() => void Notification.requestPermission().then((p) => { setAlerts(p); notify(report.meters); })}>Turn on desktop alerts</button>
            )}
            {alerts === "granted" && <span className="text-bull">Desktop alerts on</span>}
          </div>
        </div>
      )}
    </section>
  );
}
