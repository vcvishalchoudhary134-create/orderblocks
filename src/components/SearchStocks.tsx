"use client";

import { useEffect, useRef, useState } from "react";
import type { Row } from "@/lib/feed";
import { percent, price } from "@/lib/format";
import { INSTRUMENTS, NON_FNO } from "@/lib/universe";

const FNO = INSTRUMENTS.filter((i) => !i.index && i.sector !== NON_FNO);

// A search box that opens a command palette (Ctrl K or /): type, move with the arrows, Enter opens the stock.
// Starter (`locked`): every other F&O stock is listed too, with its name and sector, but its figures blurred and
// made up; opening one uses a daily pick or shows the Pro lock. `locked` is the order to list them in with no query.
export default function SearchStocks({ rows, onPick, locked }: { rows: Row[]; onPick: (symbol: string) => void; locked?: string[] }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [at, setAt] = useState(0);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const typing = e.target instanceof HTMLElement && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
      if ((e.key === "k" && (e.ctrlKey || e.metaKey)) || (e.key === "/" && !typing)) {
        e.preventDefault();
        setOpen(true);
      }
    };
    addEventListener("keydown", key);
    return () => removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    if (open) input.current?.focus();
  }, [open]);

  const q = query.trim().toUpperCase();
  // Other NSE stocks, not scanned: their chart and zones still open, loaded on demand.
  const [more, setMore] = useState<{ q: string; list: { symbol: string; name: string }[] }>({ q: "", list: [] });
  useEffect(() => {
    if (q.length < 2) return;
    const abort = new AbortController();
    const id = setTimeout(() => {
      fetch(`/api/symbols?q=${encodeURIComponent(q)}`, { signal: abort.signal })
        .then((res) => (res.ok ? res.json() : []))
        .then((list) => setMore({ q, list }))
        .catch(() => {});
    }, 200);
    return () => {
      clearTimeout(id);
      abort.abort();
    };
  }, [q]);
  const others = q.length >= 2 && more.q === q ? more.list.filter((o) => !rows.some((r) => r.symbol === o.symbol) && !(locked && FNO.some((i) => i.symbol === o.symbol))).slice(0, 5) : [];
  const found = (q
    ? rows.filter((r) => r.symbol.includes(q) || r.sector.toUpperCase().includes(q)).sort((a, b) => Number(!a.symbol.startsWith(q)) - Number(!b.symbol.startsWith(q)))
    : [...rows].sort((a, b) => Math.abs(b.fromOpen) - Math.abs(a.fromOpen))
  ).slice(0, 8);
  const seen = new Set(rows.map((r) => r.symbol));
  const hidden = !locked
    ? []
    : (q
        ? FNO.filter((i) => i.symbol.includes(q) || i.sector.toUpperCase().includes(q)).sort((a, b) => Number(!a.symbol.startsWith(q)) - Number(!b.symbol.startsWith(q)))
        : locked.flatMap((s) => FNO.filter((i) => i.symbol === s))
      ).filter((i) => !seen.has(i.symbol)).slice(0, Math.max(0, 12 - found.length));
  // Keyboard order: scanner matches, then locked ones, then other NSE stocks.
  const order = [...found.map((r) => r.symbol), ...hidden.map((i) => i.symbol), ...others.map((o) => o.symbol)];
  const close = () => {
    setOpen(false);
    setQuery("");
    setAt(0);
  };
  const pick = (symbol: string) => {
    onPick(symbol);
    close();
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        aria-label="Search stocks" className="flex w-36 shrink-0 cursor-pointer items-center whitespace-nowrap gap-2 rounded-md border border-white/10 bg-white/[0.04] px-2.5 py-1 text-muted transition hover:border-white/25 hover:text-ink"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
        Search
        <kbd className="ml-auto rounded border border-white/15 px-1.5 font-mono text-[10px]">Ctrl K</kbd>
      </button>
      {open && (
        <div className="fixed inset-0 z-50 flex items-start justify-center bg-black/60 px-4 pt-[12vh] backdrop-blur-sm" onClick={close}>
          <div
            role="dialog" aria-label="Search stocks" onClick={(e) => e.stopPropagation()}
            className="hud w-full max-w-xl overflow-hidden rounded-md border border-white/10 bg-[#07090c]/95 shadow-[0_30px_80px_-20px_rgba(0,0,0,.9)] [--hud:var(--color-accent)]"
          >
            <label className="flex items-center gap-3 border-b border-white/10 px-4 py-3">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="text-accent" aria-hidden><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
              <input
                ref={input} value={query} placeholder="Stock or sector, e.g. TATA or Banks" aria-label="Stock or sector"
                className="flex-1 bg-transparent text-base placeholder:text-muted" style={{ outline: "none" }}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setAt(0);
                }}
                onKeyDown={(e) => {
                  if (e.key === "Escape") close();
                  if (e.key === "ArrowDown") {
                    e.preventDefault();
                    setAt((i) => Math.min(order.length - 1, i + 1));
                  }
                  if (e.key === "ArrowUp") {
                    e.preventDefault();
                    setAt((i) => Math.max(0, i - 1));
                  }
                  if (e.key === "Enter") {
                    const symbol = order[at];
                    if (symbol) pick(symbol);
                  }
                }}
              />
              <kbd className="rounded border border-white/15 px-1.5 font-mono text-[10px] text-muted">Esc</kbd>
            </label>
            <p className="px-4 pb-1 pt-2.5 font-mono text-[10px] uppercase tracking-[0.18em] text-muted">{q ? `${found.length || hidden.length ? "In the scanner" : others.length ? "Not in the scanner" : "No match"}` : "Biggest movers"}</p>
            <ul className="max-h-[50vh] overflow-y-auto px-2 pb-2">
              {found.map((r, i) => {
                const tone = r.side === "bull" ? "text-bull" : r.side === "bear" ? "text-bear" : "text-muted";
                return (
                  <li key={r.symbol}>
                    <button
                      onClick={() => pick(r.symbol)} onPointerMove={() => setAt(i)}
                      className={`flex w-full cursor-pointer items-center gap-3 rounded-[4px] px-2.5 py-2 text-left ${i === at ? "bg-white/[0.07] ring-1 ring-white/10" : ""}`}
                    >
                      <span className={`w-11 rounded-[3px] py-px text-center font-mono text-[9px] font-black tracking-wider ${r.side === "bull" ? "bg-bull/15 text-bull" : r.side === "bear" ? "bg-bear/15 text-bear" : "bg-white/5 text-muted"}`}>
                        {r.side === "bull" ? "BULL" : r.side === "bear" ? "BEAR" : r.index ? "INDEX" : "—"}
                      </span>
                      <span className="min-w-0 flex-1">
                        <b className="font-display">{r.symbol}</b>
                        <span className="ml-2 text-xs text-muted">{r.sector}</span>
                      </span>
                      <span className="font-mono text-sm">{price(r.price)}</span>
                      <span className={`w-16 text-right font-mono text-sm ${r.fromOpen < 0 ? "text-bear" : "text-bull"}`}>{percent(r.fromOpen)}</span>
                      <span className={`text-xs ${tone}`} aria-hidden>{i === at ? "↵" : ""}</span>
                    </button>
                  </li>
                );
              })}
              {hidden.map((s, n) => {
                const i = found.length + n;
                return (
                  <li key={s.symbol}>
                    <button
                      onClick={() => pick(s.symbol)} onPointerMove={() => setAt(i)}
                      className={`flex w-full cursor-pointer items-center gap-3 rounded-[4px] px-2.5 py-2 text-left ${i === at ? "bg-white/[0.07] ring-1 ring-white/10" : ""}`}
                    >
                      <span aria-hidden className="w-11 select-none rounded-[3px] bg-white/10 py-px text-center font-mono text-[9px] font-black tracking-wider text-muted blur-[3px]">BULL</span>
                      <span className="min-w-0 flex-1">
                        <b className="font-display">{s.symbol}</b>
                        <span className="ml-2 text-xs text-muted">{s.sector}</span>
                      </span>
                      <span aria-hidden className="select-none font-mono text-sm blur-[4px]">0,000.00</span>
                      <span aria-hidden className="w-16 select-none text-right font-mono text-sm text-muted blur-[4px]">+0.00%</span>
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" className="size-3.5 text-violet-300" aria-label="Pro">
                        <rect x="4" y="11" width="16" height="10" rx="2" />
                        <path d="M8 11V7a4 4 0 0 1 8 0v4" />
                      </svg>
                    </button>
                  </li>
                );
              })}
              {others.length > 0 && found.length + hidden.length > 0 && (
                <li className="px-2.5 pb-1 pt-3 font-mono text-[10px] uppercase tracking-[0.18em] text-muted">Other NSE stocks · chart only</li>
              )}
              {others.map((o, n) => {
                const i = found.length + hidden.length + n;
                return (
                  <li key={o.symbol}>
                    <button
                      onClick={() => pick(o.symbol)} onPointerMove={() => setAt(i)}
                      className={`flex w-full cursor-pointer items-center gap-3 rounded-[4px] px-2.5 py-2 text-left ${i === at ? "bg-white/[0.07] ring-1 ring-white/10" : ""}`}
                    >
                      <span className="w-11 rounded-[3px] bg-white/5 py-px text-center font-mono text-[9px] font-black tracking-wider text-muted">NSE</span>
                      <span className="min-w-0 flex-1 truncate">
                        <b className="font-display">{o.symbol}</b>
                        <span className="ml-2 text-xs text-muted">{o.name}</span>
                      </span>
                      <span className="text-xs text-muted">{i === at ? "↵" : "Not scanned"}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="flex gap-4 border-t border-white/10 px-4 py-2 font-mono text-[10px] text-muted">
              <span>↑↓ move</span><span>↵ open</span><span>/ or Ctrl K anywhere</span>
            </p>
          </div>
        </div>
      )}
    </>
  );
}
