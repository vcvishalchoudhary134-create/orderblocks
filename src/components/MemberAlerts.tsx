"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { desktopNotify } from "@/lib/desktop-notify";
import type { AlertDay, AlertPage, MemberAlert } from "@/lib/member-alerts";
import { closedWait } from "@/lib/poll";
import { AlertLayout, AlertsLoading, AlertTable, DaySummary, rateOf } from "./AlertList";
import AlertPicks from "./AlertPicks";
import StockDialog from "./StockDialog";

const EVERY = 60_000;
// After a break, older alerts are listed but not announced.
const RECENT = 10 * 60_000;
const DESKTOP = "ob-alerts-desktop";
const FILTERS = [["all", "All"], ["zone", "Zones"], ["sweep", "Sweeps"]] as const;

const stored = (key: string) => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
const desktopOn = () => "Notification" in window && Notification.permission === "granted" && stored(DESKTOP) !== "off";

const dayLabel = (day: string, today: string) =>
  day === today ? "Today" : new Date(`${day}T12:00:00+05:30`).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short" });

function announce(fresh: MemberAlert[]) {
  // Many at once (just after the open) become one note.
  if (fresh.length > 3) desktopNotify(`${fresh.length} new alerts`, `ob-${fresh[0].id}`, fresh.slice(0, 5).map((a) => a.symbol).join(", "));
  else for (const a of fresh) desktopNotify(`${a.symbol} ${a.text}`, `${a.symbol}${a.text}`, a.detail);
}

// The alerts page of Pro + Telegram. The server is asked once a minute in market hours, only from this page; in a
// hidden tab only when desktop alerts are on, as that is when they are needed.
export default function MemberAlerts({ symbols }: { symbols: string[] }) {
  const [data, setData] = useState<AlertPage | null>(null);
  const [failed, setFailed] = useState(false);
  const [day, setDay] = useState<string | null>(null);
  const [filter, setFilter] = useState<(typeof FILTERS)[number][0]>("all");
  const [picked, setPicked] = useState<string | null>(null);
  const [fresh, setFresh] = useState<Set<number>>(new Set());
  // The newest alert seen so far; null until the first answer, which is not announced.
  const newest = useRef<number | null>(null);
  const load = useRef<() => void>(() => {});

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const poll = async () => {
      clearTimeout(timer);
      if (document.hidden && !desktopOn()) return;
      let wait = EVERY;
      try {
        const res = await fetch(`/api/alerts${day ? `?day=${day}` : ""}`);
        // Signed out, or the plan has ended: a reload shows the right page.
        if (res.status === 401 || res.status === 403) return location.reload();
        if (!res.ok) throw new Error();
        const next: AlertPage = await res.json();
        if (stopped) return;
        setData(next);
        setFailed(false);
        if (next.day === next.today) {
          const top = next.alerts[0]?.id ?? 0;
          const from = newest.current;
          newest.current = Math.max(top, from ?? 0);
          const arrived = from === null ? [] : next.alerts.filter((a) => a.id > from && a.at > Date.now() - RECENT);
          if (arrived.length) {
            setFresh((old) => new Set([...old, ...arrived.map((a) => a.id)]));
            if (desktopOn()) announce(arrived);
          }
        }
        if (!next.open) wait = closedWait(Date.now());
        // An earlier day does not change any more, and without picked stocks there is nothing to look for.
        if (next.day !== next.today || !next.picks.length) return;
      } catch {
        if (!stopped) setFailed(true);
      }
      if (!stopped) timer = setTimeout(poll, wait);
    };
    const back = () => !document.hidden && !stopped && void poll();
    load.current = () => void poll();
    document.addEventListener("visibilitychange", back);
    void poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", back);
    };
  }, [day]);

  const pickDay = useCallback((next: AlertDay, today: string) => setDay(next.day === today ? null : next.day), []);
  const problem = failed && (
    <p role="alert" className="flex shrink-0 items-center justify-between gap-3 rounded-xl border border-bear/40 bg-bear/10 px-4 py-2.5 text-sm">
      The alerts could not be loaded. Check your connection.
      <button onClick={() => load.current()} className="cursor-pointer font-semibold underline">Try again</button>
    </p>
  );
  if (!data) return failed ? <div className="p-3">{problem}</div> : <AlertsLoading />;

  const chosen = day ?? data.today;
  const loading = chosen !== data.day;
  const alerts = loading ? [] : data.alerts;
  const shown = alerts.filter((a) => filter === "all" || a.kind === filter);
  const none = (d: string): AlertDay => ({ day: d, alerts: 0, held: 0, broke: 0 });
  const days = data.days.some((d) => d.day === data.today) ? data.days : [none(data.today), ...data.days];
  const label = dayLabel(chosen, data.today);

  return (
    <>
      <AlertLayout side={<>
        <AlertPicks picks={data.picks} symbols={symbols} onChange={() => load.current()} />
        <DesktopSwitch />
        <section aria-label="History" className="flex min-w-0 flex-col rounded-xl border border-white/10 bg-white/[0.03] p-2 lg:min-h-0 lg:flex-1">
          <h2 className="px-2 pb-1.5 pt-1 text-sm font-semibold">History</h2>
          <div className="flex gap-1 overflow-auto [scrollbar-width:thin] lg:min-h-0 lg:flex-col">
            {days.map((d) => (
              <button key={d.day} onClick={() => pickDay(d, data.today)} aria-pressed={d.day === chosen}
                className="flex shrink-0 cursor-pointer items-center justify-between gap-4 rounded-lg px-2 py-2 text-left text-sm text-muted hover:bg-white/5 hover:text-ink focus-visible:-outline-offset-2 aria-pressed:bg-accent/15 aria-pressed:text-ink">
                <span><b className="block font-medium">{dayLabel(d.day, data.today)}</b><span className="text-xs">{d.alerts} alert{d.alerts === 1 ? "" : "s"}</span></span>
                {d.held + d.broke > 0 && <span className="text-right text-xs"><b className="block text-sm text-ink">{rateOf(d)}</b>success</span>}
              </button>
            ))}
          </div>
        </section>
      </>}>
        {problem}
        <DaySummary label={label} day={days.find((d) => d.day === chosen) ?? none(chosen)} all={days} alerts={alerts} />
        <AlertTable key={`${chosen}-${filter}`} alerts={shown} fresh={fresh} onPick={setPicked} loading={loading}
          tools={<>
            <div role="group" aria-label="Show" className="flex gap-1">
              {FILTERS.map(([id, name]) => (
                <button key={id} onClick={() => setFilter(id)} aria-pressed={filter === id}
                  className="cursor-pointer rounded-lg px-3 py-1 text-sm text-muted hover:text-ink aria-pressed:bg-accent/15 aria-pressed:text-accent">
                  {name}
                </button>
              ))}
            </div>
            <span className="text-xs text-muted">{chosen !== data.today ? label : !data.open ? "Market closed" : data.picks.length ? "Checking your stocks every minute" : ""}</span>
          </>}
          empty={data.picks.length || chosen !== data.today ? (
            <div className="max-w-sm">
              <p className="font-semibold">{alerts.length ? "No alerts of this kind" : "No alerts yet"}</p>
              <p className="mt-1 text-sm text-muted">{alerts.length ? "Choose All to see the others." : "Keep this page open from 9:15 to 3:30. An alert appears here when one of your stocks reaches its zone or sweeps a level."}</p>
            </div>
          ) : (
            <div className="max-w-sm">
              <p className="font-semibold">Pick your stocks to start</p>
              <p className="mt-1 text-sm text-muted">You get alerts only for the stocks you add.</p>
              <button onClick={() => document.getElementById("alert-stock")?.focus()} className="btn mt-3 px-4 py-2 text-sm">Add a stock</button>
            </div>
          )} />
        <p className="shrink-0 text-xs text-muted">
          Held: price touched the zone and moved away. Broke: a candle closed through it. This rates the zones, not trades. Not investment advice.
        </p>
      </AlertLayout>
      {picked && <StockDialog key={picked} symbol={picked} version={0} onClose={() => setPicked(null)} />}
    </>
  );
}

// Asks the browser for permission only when pressed: an unasked question is usually refused for good.
function DesktopSwitch() {
  const [permission, setPermission] = useState<NotificationPermission | "none" | null>(null);
  const [wanted, setWanted] = useState(true);
  const [note, setNote] = useState("");
  useEffect(() => {
    const id = setTimeout(() => {
      setPermission("Notification" in window ? Notification.permission : "none");
      setWanted(stored(DESKTOP) !== "off");
    }, 0);
    return () => clearTimeout(id);
  }, []);
  const save = (on: boolean) => {
    try {
      localStorage.setItem(DESKTOP, on ? "on" : "off");
    } catch {}
    setWanted(on);
  };
  if (!permission) return <div className="h-[74px] shrink-0" />;
  const on = permission === "granted" && wanted;
  const press = async () => {
    setNote("");
    if (on) return save(false);
    const answer = permission === "granted" ? permission : await Notification.requestPermission();
    setPermission(answer);
    if (answer !== "granted") return;
    save(true);
    if (!desktopNotify("Desktop alerts are on", "ob-test", "New alerts will look like this."))
      setNote("This browser does not show notifications from websites. Alerts still appear on this page.");
  };
  return (
    <section aria-label="Desktop alerts" className="flex shrink-0 items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.03] p-4">
      <div className="min-w-0 flex-1 text-sm">
        <p className="font-semibold">Desktop alerts {on ? "are on" : "are off"}</p>
        <p className="text-xs text-muted">
          {note || (permission === "none" ? "This browser does not support them. Alerts still appear on this page."
            : permission === "denied" ? "They are blocked in your browser. Allow notifications for this site in the browser's site settings, then reload."
            : "A note on your screen for each new alert, while this page is open in a tab.")}
        </p>
      </div>
      {(permission === "default" || permission === "granted") && (
        <button onClick={() => void press()} aria-pressed={on} className={`shrink-0 text-xs ${on ? "btn-quiet" : "btn px-3.5 py-1.5"}`}>{on ? "Turn off" : "Turn on"}</button>
      )}
    </section>
  );
}
