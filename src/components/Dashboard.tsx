"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import type { Row, Scan } from "@/lib/feed";
import { AT_ZONE, clock, distance, percent, price } from "@/lib/format";
import Flow, { sectorsOf } from "./Flow";
import HoverCard from "./HoverCard";
import SearchStocks from "./SearchStocks";
import MarketMap from "./MarketMap";
import { Tile, TopCard } from "./Setup";
import StockDialog from "./StockDialog";
import Watchlist, { useAlerts } from "./Watchlist";

const SIDES = ["bull", "bear"] as const;
type Rank = "score" | "rvol";
const RANKS: [Rank, string, string][] = [
  ["score", "Strength", "How far and how cleanly the stock moved from the open"],
  ["rvol", "RVOL", "Relative volume: today's volume so far against the usual volume of the last sessions up to the same time"],
];
// The ranking choice is kept in this browser.
const RANK_KEY = "ob-rank";
const readRank = (): Rank => (localStorage.getItem(RANK_KEY) === "rvol" ? "rvol" : "score");
const onRankChange = (notify: () => void) => {
  addEventListener(RANK_KEY, notify);
  return () => removeEventListener(RANK_KEY, notify);
};
const rankBy = (next: Rank) => {
  localStorage.setItem(RANK_KEY, next);
  dispatchEvent(new Event(RANK_KEY));
};

export default function Dashboard() {
  const router = useRouter();
  const [scan, setScan] = useState<Scan | null>(null);
  const [watch, setWatch] = useState<string[]>([]);
  const alerts = useAlerts();
  const { check } = alerts;
  const [offline, setOffline] = useState(false);
  const [hover, setHover] = useState<string | null>(null);
  const [peek, setPeek] = useState<string | null>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [atZone, setAtZone] = useState(false);
  const rank = useSyncExternalStore(onRankChange, readRank, () => "score" as Rank);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const poll = async () => {
      let wait = 20_000;
      try {
        const res = await fetch("/api/scan");
        if (res.status === 401) return router.push("/login");
        if (!res.ok) throw new Error();
        const next: Scan & { watch: string[] } = await res.json();
        if (stopped) return;
        setScan(next);
        setWatch(next.watch);
        check(next.rows, next.watch);
        setOffline(false);
        if (next.loading || !next.rows.length) wait = 2_000;
      } catch {
        if (!stopped) setOffline(true);
      }
      if (!stopped) timer = setTimeout(poll, wait);
    };
    void poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, [router, check]);

  const rows = scan?.rows ?? [];
  const stocks = rows.filter((r) => !r.index);
  const indices = rows.filter((r) => r.index);
  const loading = !scan || scan.loading || !rows.length;
  const problem = offline ? "Lost connection to the server. Retrying." : scan?.error;
  const ranked = (side: "bull" | "bear") =>
    stocks
      .filter((r) => r.side === side)
      .filter((r) => {
        const zone = side === "bull" ? r.demand : r.supply;
        return !atZone || (zone && distance(r.price, zone) <= AT_ZONE);
      })
      // By relative volume: stocks without volume data go last, ties by strength.
      .sort((a, b) => (rank === "rvol" ? (b.rvol ?? -1) - (a.rvol ?? -1) : 0) || b.score - a.score)
      .slice(0, 20);
  // Weakest to strongest, left to right: 13-20, 7-12, 4-6, then the top 3 as charts.
  const board = (side: "bull" | "bear") => {
    const list = ranked(side);
    return { list, columns: [list.slice(12), list.slice(6, 12), list.slice(3, 6)].filter((c) => c.length) };
  };
  const boards = { bull: board("bull"), bear: board("bear") };
  const sectors = sectorsOf(stocks);
  const shared = { active: hover, onHover: setHover, onPick: setPicked };
  const peeked = peek ? stocks.find((r) => r.symbol === peek) : undefined;
  const peekRank = peeked?.side ? boards[peeked.side].list.indexOf(peeked) + 1 : 0;
  const toggleWatch = useCallback(async (symbol: string) => {
    const res = await fetch("/api/watch", { method: "POST", body: JSON.stringify({ symbol }) });
    if (res.ok) setWatch(await res.json());
  }, []);


  return (
    <main className="flex flex-col pb-20 md:pb-0 md:pl-[64px] xl:h-dvh xl:min-h-[560px]">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-4 py-1.5 text-sm pr-16 sm:pr-[184px]">
        <h1 className="font-display text-lg font-bold">Scanner</h1>
        {indices.map((r) => (
          <button key={r.symbol} onClick={() => setPicked(r.symbol)} className="cursor-pointer underline-offset-4 hover:underline">
            <b>{r.symbol}</b> <span className="font-mono">{price(r.price)}</span>{" "}
            <span className={`font-mono ${r.fromOpen < 0 ? "text-bear" : "text-bull"}`}>{percent(r.fromOpen)}</span>
          </button>
        ))}
        <span className="flex flex-wrap items-center gap-x-3.5 gap-y-2 lg:ml-auto">
          <label title="Only stocks at their zone" className="flex cursor-pointer select-none items-center gap-2">
            <input type="checkbox" role="switch" checked={atZone} onChange={(e) => setAtZone(e.target.checked)} aria-label="Only stocks at their zone" className="peer sr-only" />
            <span
              aria-hidden
              className="relative h-5 w-9 rounded-full bg-line transition-colors peer-checked:bg-accent peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent after:absolute after:left-0.5 after:top-0.5 after:size-4 after:rounded-full after:bg-ink after:transition-transform peer-checked:after:translate-x-4 peer-checked:after:bg-page"
            />
            <span aria-hidden>At zone only</span>
          </label>
          <span role="radiogroup" aria-label="Rank stocks by" className="flex items-center gap-1">
            <span className="text-muted">Rank by</span>
            {RANKS.map(([id, label, hint]) => (
              <button
                key={id} type="button" role="radio" aria-checked={rank === id} title={hint} onClick={() => rankBy(id)}
                className={`cursor-pointer rounded-full border px-2.5 py-0.5 text-xs font-semibold transition-colors ${rank === id ? "border-accent bg-accent/15 text-accent" : "border-line text-muted hover:text-ink"}`}
              >
                {label}
              </button>
            ))}
          </span>
          <SearchStocks rows={rows} onPick={setPicked} />
          {/* Short, to keep the header on one line; the full sentence shows on hover and to screen readers. */}
          <span
            role="status" className="flex items-center gap-2 whitespace-nowrap"
            title={loading ? undefined : `${scan.open ? "Market open" : "Market closed"}, last candle ${clock(scan.lastCandle!, true)} · prices from ${scan.source}`}
          >
            <span aria-hidden className={`size-2 rounded-full ${scan?.open ? "bg-bull" : "bg-muted"}`} />
            {loading
              ? `Loading ${rows.length} of ${scan?.total ?? "…"}`
              : `${scan.open ? "Live" : "Closed"} · ${clock(scan.lastCandle!, true)}`}
          </span>
        </span>
      </header>
      {problem && <p role="alert" className="border-b border-bear px-4 py-2 text-sm">{problem}</p>}
      {scan && !scan.open && !loading && !problem && <ClosedNote last={scan.lastCandle} />}
      {scan?.locked && (
        <p className="flex flex-wrap items-center gap-3 border-b border-line px-4 py-2 text-sm">
          {scan.starter
            ? `Starter: the top 3 on each side, plus ${scan.starter.picksLeft} of ${scan.starter.perDay} stocks of your choice left today (search to open one). Pro shows every stock.`
            : "You are seeing the top 3 on each side. Premium shows every stock."}
          <Link href="/checkout?plan=monthly" className="font-semibold text-accent underline underline-offset-4">{scan.starter ? "Upgrade to Pro" : "See premium"}</Link>
        </p>
      )}

      <Watchlist rows={rows} watch={watch} alerts={alerts} onPick={setPicked} />

      <section aria-label="Whole market" className="grid grid-cols-2 items-center gap-x-6 px-4 pt-1.5 text-xs lg:grid-cols-[auto_minmax(0,1fr)_auto]">
        <Side label="bearish" count={scan?.down} sector={sectors.at(-1)} />
        <div className="order-last col-span-2 lg:order-none lg:col-span-1"><MarketMap rows={stocks} {...shared} /></div>
        <Side label="bullish" count={scan?.up} sector={sectors[0]} />
      </section>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-x-9 gap-y-4 px-3 py-1.5 xl:grid-cols-[minmax(0,1.4fr)_minmax(0,1.5fr)]">
        <div className="relative order-2 grid min-h-0 xl:order-1">
          {peeked && peekRank > 0 && (
            // Kept inside the chart panel: a card reaching below the window added a scrollbar, the board moved under
            // the pointer, the card changed, the scrollbar went, and the page shook.
            <div className="pointer-events-none absolute inset-y-0 right-0 z-40 flex items-start pt-[3%] max-xl:hidden">
              <HoverCard row={peeked} rank={peekRank} />
            </div>
          )}
          <Flow
            rows={stocks} indices={indices} open={scan?.open}
            first={{ bull: boards.bull.columns[0] ?? [], bear: boards.bear.columns[0] ?? [] }}
            {...shared}
          />
        </div>
        <div className="order-1 grid min-h-0 gap-2 xl:order-2 xl:grid-rows-[minmax(0,1fr)_minmax(0,1fr)]">
          {SIDES.map((side) => {
            const { list, columns } = boards[side];
            const label = side === "bull" ? "bullish" : "bearish";
            return (
              <section key={side} aria-label={`${label} stocks`} className="grid min-h-0 gap-1.5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                {columns.length > 0 && (
                  <div className="order-2 grid min-h-0 auto-cols-fr grid-flow-col gap-1.5 md:order-1">
                    {columns.map((column) => (
                      <div key={column[0].symbol} className="flex min-h-0 flex-col gap-1 *:flex-1">
                        {column.map((r) => <Tile key={r.symbol} row={r} rank={list.indexOf(r) + 1} onPeek={setPeek} {...shared} />)}
                      </div>
                    ))}
                  </div>
                )}
                <div className={`order-1 flex min-h-0 flex-col gap-1 *:flex-1 md:order-2 ${columns.length ? "" : "md:col-span-2"}`}>
                  {list.slice(0, 3).map((r, i) => (
                    <TopCard key={r.symbol} row={r} rank={i + 1} detail={scan?.tops.find((t) => t.symbol === r.symbol)} onPeek={setPeek} {...shared} />
                  ))}
                  {!list.length && (
                    <p className="panel grid place-items-center p-6 text-sm text-muted">
                      {loading ? "Loading stocks…" : atZone ? `No ${label} stock is at its zone right now.` : `No stock is clearly ${label} right now.`}
                    </p>
                  )}
                </div>
              </section>
            );
          })}
        </div>
      </div>

      <p className="px-4 pb-1 text-[10px] text-muted">
        Zones are calculated from price candles, not real order data. Prices are unofficial and can be delayed. For analysis only, not investment advice.
      </p>
      {picked && (
        <StockDialog
          key={picked} symbol={picked} row={rows.find((r) => r.symbol === picked)} version={scan} open={scan?.open} watched={watch.includes(picked)}
          onWatch={() => void toggleWatch(picked)} onClose={() => setPicked(null)}
        />
      )}
    </main>
  );
}

// When the market is closed nothing moves on the board, which new users can take for a broken page.
// No day is named: NSE holidays are not known here.
function ClosedNote({ last }: { last: number | null }) {
  return (
    <p role="status" className="flex flex-wrap items-center gap-x-2 gap-y-1 border-b border-amber-300/25 bg-amber-300/[0.07] px-4 py-2 text-sm text-amber-100">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0 text-amber-300" aria-hidden>
        <circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" />
      </svg>
      <b className="font-semibold text-amber-200">Market is closed.</b>
      <span>
        You are seeing the last session{last ? ` (${clock(last, true)})` : ""}. Live prices and zones update again from 9:15 AM on the next trading day.
      </span>
    </p>
  );
}

function Side({ label, count, sector }: {
  label: "bullish" | "bearish";
  count?: number;
  sector?: { name: string; average: number; stocks: Row[] };
}) {
  const up = label === "bullish";
  return (
    <p className={up ? "text-right" : ""}>
      <span className={`font-mono text-lg font-semibold leading-none ${up ? "text-bull" : "text-bear"}`}>{up ? "▲" : "▼"} {count ?? "–"}</span>
      <span className="text-muted"> {up ? "stocks up" : "stocks down"}</span>
      {sector && <span className="block">{up ? "Leading" : "Lagging"}: {sector.name} <span className="font-mono">{percent(sector.average)}</span></span>}
    </p>
  );
}
