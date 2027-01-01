"use client";

import { useState } from "react";

// The stocks a member gets alerts for. It is the same list as the scanner's watchlist, so stocks picked there or
// in the welcome questions are already here.
export default function AlertPicks({ picks, symbols, onChange }: { picks: string[]; symbols: string[]; onChange: () => void }) {
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const toggle = async (symbol: string) => {
    setBusy(true);
    setError("");
    try {
      const res = await fetch("/api/watch", { method: "POST", body: JSON.stringify({ symbol }) });
      if (res.ok) onChange();
      else setError((await res.json().catch(() => ({}))).error ?? "Could not save. Please try again.");
    } catch {
      setError("Could not save. Check your connection and try again.");
    }
    setBusy(false);
  };
  const add = (raw: string) => {
    const symbol = raw.trim().toUpperCase();
    if (!symbol) return;
    if (!symbols.includes(symbol)) return setError(`${symbol} is not a stock we scan.`);
    setText("");
    if (!picks.includes(symbol)) void toggle(symbol);
  };
  return (
    <section aria-label="Stocks for alerts" className="shrink-0 rounded-xl border border-white/10 bg-white/[0.03] p-4">
      <h2 className="text-sm font-semibold">Your stocks{picks.length > 0 && ` (${picks.length})`}</h2>
      <p className="text-xs text-muted">Alerts come only for these. It is the same list as your scanner watchlist.</p>
      {picks.length > 0 && (
        <div className="mt-3 flex max-h-36 flex-wrap gap-1.5 overflow-y-auto [scrollbar-width:thin]">
          {picks.map((s) => (
            <button key={s} disabled={busy} onClick={() => void toggle(s)} aria-label={`Remove ${s}`}
              className="flex cursor-pointer items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-medium hover:border-bear/60 focus-visible:-outline-offset-2 disabled:opacity-60">
              {s} <span aria-hidden className="text-muted">×</span>
            </button>
          ))}
        </div>
      )}
      <form onSubmit={(e) => { e.preventDefault(); add(text); }} className="mt-3 flex items-center gap-2">
        <input id="alert-stock" list="alert-stocks" value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a stock, such as SBIN" aria-label="Add a stock" className="field mt-0 min-w-0 flex-1 !px-3 !py-2 text-sm" />
        <button disabled={busy || !text.trim()} className="btn-quiet py-2 text-sm disabled:cursor-default disabled:opacity-50">Add</button>
      </form>
      <datalist id="alert-stocks">{symbols.filter((s) => !picks.includes(s)).map((s) => <option key={s} value={s} />)}</datalist>
      {error && <p role="alert" className="mt-2 text-xs text-bear">{error}</p>}
    </section>
  );
}
