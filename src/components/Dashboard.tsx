"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useState, useSyncExternalStore } from "react";
import type { Row, Scan } from "@/lib/feed";
import { AT_ZONE, BOARD_SIZE, clock, distance, percent, price } from "@/lib/format";
import Flow, { sectorsOf } from "./Flow";
import HoverCard, { LockedHoverCard } from "./HoverCard";
import SearchStocks from "./SearchStocks";
import MarketMap from "./MarketMap";
import { AccessLocked, LockedTile, Tile, TopCard } from "./Setup";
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

// Market hours as the server counts them (src/lib/feed.ts marketOpen): weekdays 09:15 to 15:35 IST.
const OPEN_MIN = 555;
const CLOSE_MIN = 935;
// How long a closed scanner waits before asking again: 10 min in the hour after the close, else until the next open.
function closedWait(now: number) {
  const ist = new Date(now + 19800_000);
  const minutes = ist.getUTCHours() * 60 + ist.getUTCMinutes();
  const weekday = ist.getUTCDay() % 6 !== 0;
  if (weekday && minutes >= CLOSE_MIN && minutes < CLOSE_MIN + 60) return 10 * 60_000;
  // The next weekday 09:15 IST, plus a few seconds for the server to start its refresh.
  const open = new Date(ist);
  open.setUTCHours(0, OPEN_MIN, 5, 0);
  if (!(weekday && minutes < OPEN_MIN)) open.setUTCDate(open.getUTCDate() + 1);
  while (open.getUTCDay() % 6 === 0) open.setUTCDate(open.getUTCDate() + 1);
  return Math.max(60_000, open.getTime() - ist.getTime());
}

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
    // Every 20 s while the market is open. Once it closes, the last session stays on screen without asking the
    // server again: a check every 10 min for the hour after the close (so the final candle arrives), then one at
    // the next open. Never while the tab is hidden; it catches up as soon as the tab is shown again.
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const poll = async () => {
      clearTimeout(timer);
      if (document.hidden) return;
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
        if (!next.open) wait = closedWait(Date.now());
        if (next.loading || !next.rows.length) wait = 2_000;
      } catch {
        if (!stopped) setOffline(true);
      }
      if (!stopped) timer = setTimeout(poll, wait);
    };
    const back = () => !document.hidden && !stopped && void poll();
    document.addEventListener("visibilitychange", back);
    void poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", back);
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
      .slice(0, BOARD_SIZE);
  // Weakest to strongest, left to right: 13-20, 7-12, 4-6, then the top 3 as charts.
  // On Starter the places Pro would fill are kept, as locked stand-ins (a number: their place among them).
  const board = (side: "bull" | "bear") => {
    const list = ranked(side);
    const locked = scan?.teaser && !atZone ? Math.max(0, scan.teaser[side] - list.length) : 0;
    const cells: (Row | number)[] = [...list, ...Array.from({ length: locked }, (_, i) => i)];
    return { list, locked, columns: [cells.slice(12), cells.slice(6, 12), cells.slice(3, 6)].filter((c) => c.length) };
  };
  // Starter: the stocks it cannot see, drawn on the market chart as blurred made-up lines (counts only).
  const ghosts = scan?.teaser
    ? { bull: Math.max(0, scan.up - stocks.filter((r) => r.fromOpen > 0).length), bear: Math.max(0, scan.down - stocks.filter((r) => r.fromOpen < 0).length) }
    : undefined;
  const onlyRows = (cells: (Row | number)[]) => cells.filter((c): c is Row => typeof c !== "number");
  const boards = { bull: board("bull"), bear: board("bear") };
  // Starter: one "Access locked" card, centred on the board while either side has locked places.
  const anyLocked = boards.bull.locked > 0 || boards.bear.locked > 0;
  const sectors = sectorsOf(stocks);
  const shared = { active: hover, onHover: setHover, onPick: setPicked };
  const peeked = peek ? stocks.find((r) => r.symbol === peek) : undefined;
  // A locked place on the Starter board: "locked:<side>:<rank>".
  const lockedPeek = peek?.startsWith("locked:")
    ? { side: peek.split(":")[1] as "bull" | "bear", rank: Number(peek.split(":")[2]), symbol: peek.split(":")[3] || undefined }
    : null;
  const peekRank = peeked?.side ? boards[peeked.side].list.indexOf(peeked) + 1 : 0;
  const toggleWatch = useCallback(async (symbol: string) => {
    const res = await fetch("/api/watch", { method: "POST", body: JSON.stringify({ symbol }) });
    if (res.ok) setWatch(await res.json());
  }, []);


  return (
    <main className="flex flex-col pb-20 md:pb-0 md:pl-[64px] xl:h-dvh xl:min-h-[560px]">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line px-4 py-1.5 min-h-12 text-sm pr-16 sm:pr-[184px]">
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
          <SearchStocks rows={rows} onPick={setPicked} locked={scan?.teaser ? [...(scan.teaser.names?.bull ?? []), ...(scan.teaser.names?.bear ?? [])] : undefined} />
          {/* Short, to keep the header on one line; the full sentence shows on hover and to screen readers. */}
          <span
            role="status"
            // Closed is the only place the page now says so (the banner was removed), so it is marked in amber.
            className={`flex items-center gap-2 whitespace-nowrap ${!loading && !scan.open ? "rounded-full border border-amber-300/40 bg-amber-300/10 px-2.5 py-0.5 font-semibold text-amber-200" : ""}`}
            title={loading ? undefined : `${scan.open ? "Market open" : "Market closed: showing the last session. Live again from 9:15 AM next trading day."} Last candle ${clock(scan.lastCandle!, true)} · prices from ${scan.source}`}
          >
            <span aria-hidden className={`size-2 rounded-full ${scan?.open ? "bg-bull" : loading ? "bg-muted" : "bg-amber-300 shadow-[0_0_8px_var(--color-amber-300)]"}`} />
            {loading
              ? `Loading ${rows.length} of ${scan?.total ?? "…"}`
              : `${scan.open ? "Live" : "Closed"} · ${clock(scan.lastCandle!, true)}`}
          </span>
        </span>
      </header>
      {problem && <p role="alert" className="border-b border-bear px-4 py-2 text-sm">{problem}</p>}
      {/* Market closed shows in the header's status ("Closed · time"), so only the Starter limits get a row here. */}
      {scan?.locked && (
            <p className="flex min-w-0 items-center gap-3 border-b border-line px-4 py-2 text-sm">
              <span className="min-w-0 truncate" title={scan.starter ? "Search to open a stock of your choice. Pro shows every stock." : undefined}>
                {scan.starter
                  ? <><b className="font-semibold">Starter:</b> top 3 each side, plus {scan.starter.picksLeft} of {scan.starter.perDay} stocks of your choice left today.</>
                  : "You are seeing the top 3 on each side. Premium shows every stock."}
              </span>
              <Link href="/checkout?plan=monthly" className="shrink-0 whitespace-nowrap font-semibold text-accent underline underline-offset-4">{scan.starter ? "Upgrade to Pro" : "See premium"}</Link>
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
          {lockedPeek && (
            <div className="pointer-events-none absolute inset-y-0 right-0 z-40 flex items-start pt-[3%] max-xl:hidden">
              <LockedHoverCard side={lockedPeek.side} rank={lockedPeek.rank} symbol={lockedPeek.symbol} perDay={scan?.teaser?.proPerDay} />
            </div>
          )}
          {peeked && peekRank > 0 && (
            // Kept inside the chart panel: a card reaching below the window added a scrollbar, the board moved under
            // the pointer, the card changed, the scrollbar went, and the page shook.
            <div className="pointer-events-none absolute inset-y-0 right-0 z-40 flex items-start pt-[3%] max-xl:hidden">
              <HoverCard row={peeked} rank={peekRank} />
            </div>
          )}
          <Flow
            rows={stocks} indices={indices} open={scan?.open} ghosts={ghosts}
            first={{ bull: onlyRows(boards.bull.columns[0] ?? []), bear: onlyRows(boards.bear.columns[0] ?? []) }}
            {...shared}
          />
        </div>
        <div className="relative order-1 grid min-h-0 gap-2 xl:order-2 xl:grid-rows-[minmax(0,1fr)_minmax(0,1fr)]">
          {anyLocked && scan?.teaser && (
            // Over the tile columns (left 1.2 of 2.2 parts from md up), halfway between the two sides.
            <div className="pointer-events-none absolute inset-0 z-30 grid place-items-center md:right-[45%]">
              <AccessLocked perDay={scan.teaser.proPerDay} />
            </div>
          )}
          {SIDES.map((side) => {
            const { list, columns } = boards[side];
            const label = side === "bull" ? "bullish" : "bearish";
            return (
              <section key={side} aria-label={`${label} stocks`} className="grid min-h-0 gap-1.5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
                {columns.length > 0 && (
                  <div className="relative order-2 grid min-h-0 auto-cols-fr grid-flow-col gap-1.5 md:order-1">
                    {columns.map((column, ci) => (
                      <div key={ci} className="flex min-h-0 flex-col gap-1 *:flex-1">
                        {column.map((c) => typeof c === "number"
                          ? <LockedTile key={`locked-${c}`} side={side} seed={list.length + c + 1} name={scan?.teaser?.names?.[side]?.[c]} onPeek={setPeek} />
                          : <Tile key={c.symbol} row={c} rank={list.indexOf(c) + 1} onPeek={setPeek} {...shared} />)}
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
