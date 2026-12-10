"use client";

import { useCallback, useRef, useState, useSyncExternalStore } from "react";
import type { Zone } from "@/lib/engine";
import type { Row } from "@/lib/feed";
import { AT_ZONE, distance, distanceLabel, percent, price } from "@/lib/format";

export type Alert = { id: number; symbol: string; text: string; side: "bull" | "bear" };

// The zone that matters for a row: its side's zone, or the nearer one when it has no side.
export function zoneOf(r: Row): Zone | null {
  if (r.side) return r.side === "bull" ? r.demand : r.supply;
  const both = [r.demand, r.supply].filter((z) => z !== null);
  return both.sort((a, b) => distance(r.price, a) - distance(r.price, b))[0] ?? null;
}

const KEY = "alerts";
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => (listeners.add(fn), () => listeners.delete(fn));
const alertsOn = () => localStorage.getItem(KEY) !== "off";

// Watches the user's stocks and the top 3 on each side. After each scan, any of them that has just reached its
// zone, or just swept a high or low, raises an alert: on the page, and as a browser notification if allowed.
export function useAlerts() {
  const on = useSyncExternalStore(subscribe, alertsOn, () => true);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const last = useRef(new Map<string, { atZone: boolean; sweep: Row["sweep"] }>());
  const id = useRef(0);

  const check = useCallback((rows: Row[], watch: string[]) => {
    const stocks = rows.filter((r) => !r.index);
    const tops = (["bull", "bear"] as const).flatMap((side) =>
      stocks.filter((r) => r.side === side).sort((a, b) => b.score - a.score).slice(0, 3).map((r) => r.symbol),
    );
    const followed = new Set([...watch, ...tops]);
    const fresh: Alert[] = [];
    for (const r of rows) {
      if (!followed.has(r.symbol)) continue;
      const zone = zoneOf(r);
      const now = { atZone: !!zone && distance(r.price, zone) <= AT_ZONE, sweep: r.sweep };
      const before = last.current.get(r.symbol);
      last.current.set(r.symbol, now);
      if (!before) continue;
      const side = zone?.side === "supply" ? "bear" : "bull";
      if (now.atZone && !before.atZone && zone)
        fresh.push({ id: ++id.current, symbol: r.symbol, side, text: `reached its ${zone.side} zone ${price(zone.bottom)} – ${price(zone.top)}` });
      if (now.sweep && now.sweep !== before.sweep)
        fresh.push({
          id: ++id.current, symbol: r.symbol, side: now.sweep === "high" ? "bear" : "bull",
          text: `swept the liquidity ${now.sweep === "high" ? "above an earlier high" : "below an earlier low"} and closed back`,
        });
    }
    if (!fresh.length || !alertsOn()) return;
    setAlerts((list) => [...fresh, ...list].slice(0, 4));
    if ("Notification" in window && Notification.permission === "granted")
      for (const a of fresh) new Notification(`${a.symbol} ${a.text}`, { tag: `${a.symbol}${a.text}` });
  }, []);

  const toggle = useCallback(() => {
    localStorage.setItem(KEY, alertsOn() ? "off" : "on");
    listeners.forEach((fn) => fn());
    if (alertsOn() && "Notification" in window && Notification.permission === "default") void Notification.requestPermission();
  }, []);
  const dismiss = useCallback((alertId: number) => setAlerts((list) => list.filter((a) => a.id !== alertId)), []);

  return { on, alerts, check, toggle, dismiss };
}

export default function Watchlist({ rows, watch, alerts, onPick }: {
  rows: Row[];
  watch: string[];
  alerts: ReturnType<typeof useAlerts>;
  onPick: (symbol: string) => void;
}) {
  return (
    <>
      <section aria-label="Watchlist" className="flex items-center gap-2 border-b border-line px-4 py-1 text-xs">
        <span className="flex shrink-0 items-center gap-1 font-semibold text-accent">
          <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M12 3l2.8 5.8 6.2.9-4.5 4.4 1 6.3-5.5-3-5.5 3 1-6.3L3 9.7l6.2-.9z" /></svg>
          Watchlist
        </span>
        <ul className="flex min-w-0 flex-1 gap-1.5 overflow-x-auto [scrollbar-width:none]">
          {watch.map((symbol) => {
            const r = rows.find((x) => x.symbol === symbol);
            const zone = r && zoneOf(r);
            const d = r && zone ? distance(r.price, zone) : null;
            return (
              <li key={symbol} className="shrink-0">
                <button
                  onClick={() => onPick(symbol)}
                  className={`flex cursor-pointer items-center gap-1.5 rounded-full px-2.5 py-0.5 hover:bg-white/10 ${d !== null && d <= AT_ZONE ? "bg-accent/15" : "bg-white/[0.05]"}`}
                >
                  <b>{symbol}</b>
                  {r ? (
                    <>
                      <span className={`font-mono ${r.fromOpen < 0 ? "text-bear" : "text-bull"}`}>{percent(r.fromOpen)}</span>
                      {d !== null && <span className={d <= AT_ZONE ? "text-accent" : "text-muted"}>{distanceLabel(d)}</span>}
                      {r.sweep && <span className="rounded bg-ink/10 px-1 text-[10px]">sweep</span>}
                    </>
                  ) : (
                    <span className="text-muted">premium</span>
                  )}
                </button>
              </li>
            );
          })}
          {!watch.length && <li className="text-muted">Open any stock and press Watch to follow it here. You get an alert when it reaches its zone.</li>}
        </ul>
        <button
          onClick={alerts.toggle} aria-pressed={alerts.on}
          className="flex shrink-0 cursor-pointer items-center gap-1 rounded-full px-2 py-0.5 text-muted hover:text-ink aria-pressed:text-accent"
          title="Alerts when a watched or top-3 stock reaches its zone or sweeps a level"
        >
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 20a2 2 0 0 0 4 0" />
            {!alerts.on && <path d="M3 3l18 18" />}
          </svg>
          Alerts {alerts.on ? "on" : "off"}
        </button>
      </section>
      {alerts.alerts.length > 0 && (
        <ol aria-live="polite" className="fixed bottom-20 right-4 z-40 flex w-80 flex-col gap-2 md:bottom-4">
          {alerts.alerts.map((a) => (
            <li key={a.id} className={`flex items-start gap-2 rounded-xl border-l-4 bg-panel p-3 text-sm shadow-2xl ${a.side === "bull" ? "border-bull" : "border-bear"}`}>
              <button onClick={() => onPick(a.symbol)} className="flex-1 cursor-pointer text-left">
                <b>{a.symbol}</b> {a.text}
              </button>
              <button onClick={() => alerts.dismiss(a.id)} aria-label="Dismiss" className="cursor-pointer text-muted hover:text-ink">✕</button>
            </li>
          ))}
        </ol>
      )}
    </>
  );
}
