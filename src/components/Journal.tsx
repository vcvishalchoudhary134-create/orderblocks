"use client";

import { useState, useSyncExternalStore } from "react";

type Trade = {
  id: string; date: string; symbol: string; side: "long" | "short";
  quantity: number; entry: number; exit: number; setup: string; note: string;
};

const listeners = new Set<() => void>();
const subscribe = (f: () => void) => {
  listeners.add(f);
  window.addEventListener("storage", f);
  return () => {
    listeners.delete(f);
    window.removeEventListener("storage", f);
  };
};

const profit = (t: Trade) => (t.exit - t.entry) * t.quantity * (t.side === "long" ? 1 : -1);
const total = (list: Trade[]) => list.reduce((sum, t) => sum + profit(t), 0);
const money = (n: number) => `${n < 0 ? "−" : n > 0 ? "+" : ""}₹${Math.abs(n).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;
const tone = (n: number) => (n < 0 ? "text-bear" : n > 0 ? "text-bull" : "");

// `bare`: inside the journal page's tabs, which already leave room for the sidebar.
export default function Journal({ userId, bare = false }: { userId: number; bare?: boolean }) {
  // Separate per account, in case two people share a browser.
  const key = `journal-${userId}`;
  const raw = useSyncExternalStore(subscribe, () => localStorage.getItem(key) ?? "[]", () => null);
  const save = (trades: Trade[]) => {
    localStorage.setItem(key, JSON.stringify(trades));
    listeners.forEach((f) => f());
  };
  return (
    <div className={bare ? "" : "pb-20 md:pb-0 md:pl-[64px]"}><main className="mx-auto max-w-[1400px] p-4">
      {!bare && <>
        <h1 className="text-2xl font-semibold">Trading journal</h1>
        <p className="mt-1 text-sm text-muted">Saved to your account and synced across your devices.</p>
      </>}
      {raw !== null && <Book trades={JSON.parse(raw)} save={save} />}
    </main></div>
  );
}

function Book({ trades, save }: { trades: Trade[]; save: (trades: Trade[]) => void }) {
  const today = new Date().toLocaleDateString("en-CA");
  const [month, setMonth] = useState(today.slice(0, 7));
  // The form replaces the calendar while a trade is being added.
  const [adding, setAdding] = useState(false);
  const shown = trades.filter((t) => t.date.startsWith(month)).sort((a, b) => b.date.localeCompare(a.date));
  const wins = shown.filter((t) => profit(t) > 0).length;
  const [year, number] = month.split("-").map(Number);
  const blanks = (new Date(year, number - 1, 1).getDay() + 6) % 7;
  const days = new Date(year, number, 0).getDate();

  const add = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget;
    const f = Object.fromEntries(new FormData(form)) as Record<string, string>;
    save([...trades, {
      id: crypto.randomUUID(), date: f.date, symbol: f.symbol.trim().toUpperCase(), side: f.side as Trade["side"],
      quantity: +f.quantity, entry: +f.entry, exit: +f.exit, setup: f.setup.trim(), note: f.note.trim(),
    }]);
    setMonth(f.date.slice(0, 7));
    setAdding(false);
  };

  if (adding)
    return (
      <form onSubmit={add} className="panel mt-5 grid grid-cols-2 gap-3 p-4 text-sm text-muted sm:grid-cols-4">
        <h2 className="col-span-full text-lg font-semibold text-ink">Add a trade</h2>
        <label>Date<input name="date" type="date" required defaultValue={today} className="field" /></label>
        <label>Stock<input name="symbol" required autoFocus className="field" /></label>
        <label>Side<select name="side" className="field"><option value="long">Long</option><option value="short">Short</option></select></label>
        <label>Quantity<input name="quantity" type="number" min="1" step="1" required className="field" /></label>
        <label>Entry price<input name="entry" type="number" min="0" step="0.01" required className="field" /></label>
        <label>Exit price<input name="exit" type="number" min="0" step="0.01" required className="field" /></label>
        <label>Setup<input name="setup" className="field" /></label>
        <label>Note<input name="note" className="field" /></label>
        <span className="col-span-full flex gap-3">
          <button className="btn px-6">Save trade</button>
          <button type="button" onClick={() => setAdding(false)} className="btn-ghost px-6">Cancel</button>
        </span>
      </form>
    );

  return (
    <>
      <div className="mt-6 flex flex-wrap items-end gap-x-8 gap-y-3">
        <label className="text-sm text-muted">Month<input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} className="field" /></label>
        <p><span className="block text-sm text-muted">Profit and loss</span><b className={tone(total(shown))}>{money(total(shown))}</b></p>
        <p><span className="block text-sm text-muted">Winning trades</span><b>{wins} of {shown.length}</b></p>
        <button onClick={() => setAdding(true)} className="btn ml-auto px-5 py-2 text-sm">+ Add trade</button>
      </div>

      <div className="mt-4 grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-line bg-line text-xs">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="bg-page px-1.5 py-1 text-muted">{d}</div>)}
        {Array.from({ length: Math.ceil((blanks + days) / 7) * 7 }, (_, i) => {
          const day = i - blanks + 1;
          const list = shown.filter((t) => +t.date.slice(8) === day);
          return (
            <div key={i} className="min-h-14 bg-panel p-1.5">
              {day > 0 && day <= days && <span className="text-muted">{day}</span>}
              {list.length > 0 && <b className={`block ${tone(total(list))}`}>{money(total(list))}</b>}
            </div>
          );
        })}
      </div>

      {shown.length ? (
        <div className="mt-6 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-muted">
              <tr>{["Date", "Stock", "Side", "Quantity", "Entry", "Exit", "Result", "Setup", "Note", ""].map((h) => <th key={h} className="py-1 pr-4 font-normal">{h}</th>)}</tr>
            </thead>
            <tbody>
              {shown.map((t) => (
                <tr key={t.id} className="border-t border-line *:py-1.5 *:pr-4">
                  <td className="whitespace-nowrap">{t.date}</td><td className="font-medium">{t.symbol}</td><td>{t.side}</td>
                  <td>{t.quantity}</td><td>{t.entry}</td><td>{t.exit}</td>
                  <td className={`font-medium ${tone(profit(t))}`}>{money(profit(t))}</td><td>{t.setup}</td><td>{t.note}</td>
                  <td><button onClick={() => confirm(`Delete the ${t.symbol} trade?`) && save(trades.filter((x) => x.id !== t.id))} className="btn-quiet">Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="mt-6 text-sm text-muted">No trades in this month.</p>
      )}
    </>
  );
}
