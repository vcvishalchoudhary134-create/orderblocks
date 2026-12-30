import { analyze, istDay, resample, session, type Analysis, type Candle, type Sweep } from "./engine";
import { mergeToday, todayOf } from "./feed-merge";
import { claimRefresh, endTurn, readShared, shareToday } from "./feed-share";
import { fetchCandles, flushCandles, RateLimited, saveCandles, savedCandles, source } from "./prices";
import { onTick, startStream, streaming, type Tick } from "./stream";
import { seedHistory, upstoxKey, upstoxPrices, upstoxReady } from "./upstox";
import { INSTRUMENTS, type Instrument } from "./universe";

// Serverless hosts (Vercel) freeze a function once its response is sent: background work must be handed to after(),
// and long-lived connections (the Upstox live stream) cannot stay open.
const serverless = !!process.env.VERCEL;

// 221 stocks every 5 minutes is 1,326 calls in 30 minutes; every 2 minutes would be 3,315, over Upstox's 2,000.
// Between loads, the last prices (one call for all stocks, every 30 seconds) keep the forming candle moving.
const OPEN_REFRESH = (serverless ? 5 : 2) * 60_000;
// How often new prices are worked into the whole board. An opened chart always gets them at once (detail()).
const ANALYZE_EVERY = serverless ? 60_000 : 3000;
// Another server is loading: look again for its candles after this long.
const SHARED_AGAIN = 20_000;
// A refresh that has not ended by now was stopped by the host.
const REFRESH_LOST = 150_000;
const CLOSED_REFRESH = 15 * 60_000;
const RATE_LIMIT_PAUSE = 60_000;

type Session = ReturnType<typeof session>;
type Entry = { instrument: Instrument; candles: Candle[]; analysis: Analysis; session: Session; at: number };
type State = {
  entries: Map<string, Entry>;
  running: boolean;
  startedAt: number;
  pausedUntil: number;
  error: string | null;
  pricedAt: number;
  // Stocks whose candles moved with live ticks since their analysis was last run.
  dirty: Set<string>;
  analyzedAt: number;
  hooked: boolean;
  // When the candles taken from another server were loaded (feed-share.ts).
  sharedAt: number;
};

// Kept on globalThis so dev-server reloads don't refetch everything.
const store = globalThis as unknown as { feedV7?: State };
const state = (store.feedV7 ??= {
  entries: new Map(),
  running: false,
  startedAt: 0,
  pausedUntil: 0,
  error: null,
  pricedAt: 0,
  dirty: new Set(),
  analyzedAt: 0,
  hooked: false,
  sharedAt: 0,
});

export function marketOpen(now: number) {
  const ist = new Date(now + 19800_000);
  const minutes = ist.getUTCHours() * 60 + ist.getUTCMinutes();
  const weekday = ist.getUTCDay() % 6 !== 0;
  return weekday && minutes >= 555 && minutes < 935; // 09:15 to 15:35, to catch the last candle
}

function add(instrument: Instrument, candles: Candle[], at: number) {
  const analysis = analyze(candles, 300, Date.now() / 1000);
  state.entries.set(instrument.symbol, { instrument, candles, analysis, session: session(candles), at });
}

const refreshEvery = (now: number) => (marketOpen(now) ? OPEN_REFRESH : CLOSED_REFRESH);

// On Vercel: takes the candles another server loaded, or loads them for all servers when it is this one's turn.
async function refreshShared() {
  state.running = true;
  state.startedAt = Date.now();
  const every = refreshEvery(state.startedAt);
  let mine = false;
  try {
    const shared = await readShared(state.sharedAt);
    if (shared) {
      state.sharedAt = shared.at;
      for (const i of INSTRUMENTS) {
        const today = shared.today[i.symbol];
        const own = state.entries.get(i.symbol);
        // Without the earlier sessions there is too little history; those come from the saved candles (ready()).
        if (!today || !own) continue;
        add(i, mergeToday(own.candles, today), shared.at);
        state.dirty.delete(i.symbol);
      }
      state.error = null;
    }
    mine = Date.now() - state.sharedAt >= every && (await claimRefresh(Date.now(), every));
    if (mine) {
      const at = Date.now();
      const complete = await refresh();
      // After a load that was cut short, the next turn comes a minute later, not a full round later.
      state.sharedAt = complete ? at : at - every + RATE_LIMIT_PAUSE;
      await shareToday(state.sharedAt, todayOf([...state.entries].map(([s, e]) => [s, e.candles])));
      mine = false;
    }
    // The next look: when these candles are due again, or soon if another server is loading new ones.
    state.startedAt = Math.max(state.sharedAt, Date.now() - every + SHARED_AGAIN);
  } catch (e) {
    console.error("Shared prices:", e instanceof Error ? e.message : e);
    if (mine) await endTurn().catch(() => {});
    state.startedAt = Date.now() - every + RATE_LIMIT_PAUSE;
  } finally {
    state.running = false;
  }
}

// Loads every stock from the price source. True when it got through all of them.
async function refresh() {
  state.running = true;
  state.startedAt = Date.now();
  // Missing and oldest first, so a refresh that gets cut short is continued by the next one.
  const age = (i: Instrument) => state.entries.get(i.symbol)?.at ?? 0;
  const queue = [...INSTRUMENTS].sort((a, b) => age(a) - age(b));
  let failed = 0;
  let limited = false;
  const worker = async () => {
    for (let next = queue.shift(); next && !limited; next = queue.shift()) {
      try {
        const candles = await fetchCandles(next);
        if (candles.length < 30) throw new Error("too little history");
        add(next, candles, Date.now());
        saveCandles(next.symbol, candles);
      } catch (e) {
        failed++;
        if (e instanceof RateLimited) limited = true;
      }
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  await flushCandles();
  state.error = limited
    ? "The price source is limiting requests. Continuing in 1 minute."
    : failed > INSTRUMENTS.length / 2
      ? "Could not reach the price source. Showing the last prices loaded."
      : null;
  if (limited) {
    state.pausedUntil = Date.now() + RATE_LIMIT_PAUSE;
    state.startedAt = 0;
  }
  state.running = false;
  return !limited;
}

// A new price moves the current 5-minute candle, or starts the next one. Analysis catches up in scan().
function applyPrice(symbol: string, { price: p, t }: Tick) {
  const entry = state.entries.get(symbol);
  if (!entry || !p) return;
  const bucket = t - (t % 300);
  const last = entry.candles.at(-1)!;
  if (bucket > last.t && istDay(bucket) === istDay(last.t)) entry.candles = [...entry.candles, { t: bucket, o: p, h: p, l: p, c: p, v: 0 }];
  else if (bucket === last.t) entry.candles = [...entry.candles.slice(0, -1), { ...last, h: Math.max(last.h, p), l: Math.min(last.l, p), c: p }];
  else return;
  state.dirty.add(symbol);
}

function catchUp(symbols: Iterable<string>) {
  for (const symbol of symbols) {
    const e = state.entries.get(symbol);
    if (e) add(e.instrument, e.candles, e.at);
    state.dirty.delete(symbol);
  }
}

// Without the live feed: one Upstox call every 30 seconds updates every stock's last price.
async function updatePrices() {
  state.pricedAt = Date.now();
  try {
    const t = Math.floor(Date.now() / 1000);
    for (const [symbol, price] of await upstoxPrices([...state.entries.keys()])) applyPrice(symbol, { price, t });
  } catch {}
}

let restoring: Promise<void> | null = null;

// After a restart, the candles saved in the database, so the first page shows data at once.
export function ready() {
  if (state.entries.size) return Promise.resolve();
  return (restoring ??= savedCandles()
    .then((saved) => {
      for (const i of INSTRUMENTS) {
        const candles = saved.get(i.symbol);
        if (!candles || state.entries.has(i.symbol)) continue;
        add(i, candles, 0);
        seedHistory(i.symbol, candles);
      }
    })
    .catch(() => {
      restoring = null;
    }));
}

// Starts whatever refreshing is due and returns it, so a route can keep the function alive for it (after()).
// Refreshes only happen while somebody has the page open (or the Telegram loop is running).
export function ensureFresh(): Promise<unknown> {
  const now = Date.now();
  const work: Promise<unknown>[] = [ready()];
  const due = now >= state.startedAt + refreshEvery(now);
  const busy = state.running && now < state.startedAt + REFRESH_LOST;
  if (!busy && due && now >= state.pausedUntil) work.push(serverless ? refreshShared() : refresh());
  if (upstoxReady() && !serverless && !state.hooked) {
    state.hooked = true;
    onTick(applyPrice);
    startStream(INSTRUMENTS.map((i) => i.symbol), () => marketOpen(Date.now()));
  }
  if (upstoxReady() && !streaming() && marketOpen(now) && state.entries.size && now - state.pricedAt > 30_000) work.push(updatePrices());
  return Promise.all(work);
}

export type Row = Omit<Analysis, "zones" | "above" | "below" | "sweeps"> & Session & {
  symbol: string;
  sector: string;
  index: boolean;
  // A sweep in the last 30 minutes.
  sweep: "high" | "low" | null;
};
export type Scan = {
  rows: Row[];
  tops: Detail[];
  locked: boolean;
  // Starter only (added by /api/scan): today's own picks and how many are left.
  starter?: { picks: string[]; picksLeft: number; perDay: number };
  // Starter only: how many places each side of the board would fill on Pro, the names in those places (in
  // strength order, after the stocks Starter can open), and Pro's price a day. Names only: no price, zone or
  // level of a locked stock leaves the server, so the blurred figures around a name are made up.
  teaser?: { bull: number; bear: number; names: { bull: string[]; bear: string[] }; proPerDay: number };
  up: number;
  down: number;
  total: number;
  loading: boolean;
  error: string | null;
  lastCandle: number | null;
  open: boolean;
  source: string;
};

// Without full access, only the indices and the top 3 stocks on each side leave the server.
export function scan(full: boolean): Scan {
  if (state.dirty.size && Date.now() - state.analyzedAt > ANALYZE_EVERY) {
    state.analyzedAt = Date.now();
    catchUp([...state.dirty]);
  }
  const entries = INSTRUMENTS.flatMap((i) => state.entries.get(i.symbol) ?? []);
  const lastCandle = entries.length ? Math.max(...entries.map((e) => e.candles.at(-1)!.t)) : null;
  const every: Row[] = entries
    // A stock with no candles from the latest session would rank on an old day's move.
    .filter((e) => istDay(e.candles.at(-1)!.t) === istDay(lastCandle!))
    .map(({ instrument: { symbol, sector, index }, analysis: a, session: s }) => ({
      symbol, sector, index, ...s,
      price: a.price, fromOpen: a.fromOpen, score: a.score, side: a.side, demand: a.demand, supply: a.supply, record: a.record,
      sweep: a.sweeps.filter((w: Sweep) => w.t >= lastCandle! - 1800).at(-1)?.side ?? null,
    }));
  const stocks = every.filter((r) => !r.index);
  const top = (["bull", "bear"] as const).flatMap((side) =>
    stocks.filter((r) => r.side === side).sort((a, b) => b.score - a.score).slice(0, 3),
  );
  // The board can also be ranked by relative volume: its top 3 need their candles as well.
  const byVolume = full
    ? (["bull", "bear"] as const).flatMap((side) =>
        stocks.filter((r) => r.side === side && r.rvol !== null && !top.includes(r)).sort((a, b) => b.rvol! - a.rvol!).slice(0, 3))
    : [];
  return {
    rows: full ? every : [...every.filter((r) => r.index), ...top],
    tops: [...top, ...byVolume].map((r) => {
      const d = detail(r.symbol, 5)!;
      return { ...d, candles: d.candles.slice(-60) };
    }),
    locked: !full,
    up: stocks.filter((r) => r.fromOpen > 0).length,
    down: stocks.filter((r) => r.fromOpen < 0).length,
    total: INSTRUMENTS.length,
    loading: state.running && entries.length < INSTRUMENTS.length * 0.9,
    error: state.error,
    lastCandle,
    open: marketOpen(Date.now()),
    source: source(),
  };
}

export type Detail = { symbol: string; candles: Candle[]; analysis: Analysis };

export function detail(symbol: string, minutes: 5 | 15 | 60): Detail | null {
  if (state.dirty.has(symbol)) catchUp([symbol]);
  const entry = state.entries.get(symbol) ?? others.get(symbol);
  if (!entry) return null;
  const candles = minutes === 5 ? entry.candles : resample(entry.candles, minutes * 60);
  const analysis = minutes === 5 ? entry.analysis : analyze(candles, minutes * 60, Date.now() / 1000);
  return { symbol, candles: candles.slice(-120), analysis };
}

// Any other NSE stock, loaded when somebody opens its chart from search and kept for a few minutes.
// These are not scanned, so they never appear on the board.
const others = ((globalThis as unknown as { feedOthers?: Map<string, Entry> }).feedOthers ??= new Map());
const loading = new Map<string, Promise<void>>();
const scanned = new Set(INSTRUMENTS.map((i) => i.symbol));

export const isNseStock = (symbol: string) => scanned.has(symbol) || !!upstoxKey(symbol);

export async function lookup(symbol: string) {
  if (scanned.has(symbol) || !upstoxKey(symbol)) return;
  const now = Date.now();
  const kept = others.get(symbol);
  if (kept && now - kept.at < (marketOpen(now) ? OPEN_REFRESH : CLOSED_REFRESH)) return;
  let work = loading.get(symbol);
  if (!work) {
    work = (async () => {
      try {
        const instrument: Instrument = { symbol, sector: "Not scanned", index: false };
        const candles = await fetchCandles(instrument);
        if (candles.length >= 30) {
          const analysis = analyze(candles, 300, Date.now() / 1000);
          others.set(symbol, { instrument, candles, analysis, session: session(candles), at: Date.now() });
          // Keep memory small: only the 30 charts opened last.
          if (others.size > 30) others.delete(others.keys().next().value!);
        }
      } catch {
      } finally {
        loading.delete(symbol);
      }
    })();
    loading.set(symbol, work);
  }
  await work;
}
