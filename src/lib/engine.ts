// Order-block analysis. Pure functions over OHLC candles; times are unix seconds.

export type Candle = { t: number; o: number; h: number; l: number; c: number; v?: number };
export type Zone = {
  side: "demand" | "supply";
  top: number;
  bottom: number;
  t: number;
  tested: boolean;
};
export type Analysis = {
  price: number;
  fromOpen: number;
  score: number;
  side: "bull" | "bear" | null;
  zones: Zone[];
  demand: Zone | null;
  supply: Zone | null;
  above: number[];
  below: number[];
  record: ZoneRecord;
  sweeps: Sweep[];
};
// How this stock's past zones did once price came back to them.
export type ZoneRecord = { held: number; broke: number };
// Price ran past an earlier swing high (or low) and closed back inside: stops taken, then rejected.
export type Sweep = { t: number; p: number; side: "high" | "low" };

const IST = 19800;
export const istDay = (t: number) => Math.floor((t + IST) / 86400);

export function resample(candles: Candle[], seconds: number): Candle[] {
  const out: Candle[] = [];
  for (const k of candles) {
    // Buckets start at 09:15 IST (03:45 UTC), as NSE's own hourly candles do. 5 and 15 minutes are unaffected.
    const t = k.t - ((k.t - 2700) % seconds);
    const last = out.at(-1);
    if (last?.t === t) {
      last.h = Math.max(last.h, k.h);
      last.l = Math.min(last.l, k.l);
      last.c = k.c;
      last.v = (last.v ?? 0) + (k.v ?? 0);
    } else out.push({ ...k, t });
  }
  return out;
}

function averageRange(c: Candle[], n = 14): number[] {
  const tr = c.map((k, i) =>
    i ? Math.max(k.h, c[i - 1].c) - Math.min(k.l, c[i - 1].c) : k.h - k.l,
  );
  return tr.map((_, i) => {
    const window = tr.slice(Math.max(0, i - n + 1), i + 1);
    return window.reduce((a, b) => a + b, 0) / window.length;
  });
}

type Swing = { i: number; p: number };

// A swing is a bar whose high (or low) is beyond the 3 bars on each side.
function swings(c: Candle[], w = 3) {
  const highs: Swing[] = [];
  const lows: Swing[] = [];
  for (let i = w; i < c.length - w; i++) {
    const near = [...c.slice(i - w, i), ...c.slice(i + 1, i + w + 1)];
    if (near.every((k) => k.h < c[i].h)) highs.push({ i, p: c[i].h });
    if (near.every((k) => k.l > c[i].l)) lows.push({ i, p: c[i].l });
  }
  return { highs, lows };
}

// Demand zone: the last down candle before a strong move that closes above a swing high.
// Supply zone: the mirror image. A close through the far side removes the zone.
type Candidate = { side: Zone["side"]; top: number; bottom: number; t: number; i: number };

// Every zone that ever formed, broken or not. `i` is the candle that broke structure.
function candidates(c: Candle[], range = averageRange(c)): Candidate[] {
  const { highs, lows } = swings(c);
  const out: Candidate[] = [];

  const scan = (points: Swing[], up: boolean) => {
    const used = new Set<number>();
    for (const s of points) {
      const i = c.findIndex((k, n) => n > s.i && (up ? k.c > s.p : k.c < s.p));
      if (i < 0) continue;

      let j = i - 1;
      const limit = Math.max(s.i, i - 12);
      while (j >= limit && !(up ? c[j].c < c[j].o : c[j].c > c[j].o)) j--;
      if (j < limit || used.has(j)) continue;

      const { h: top, l: bottom, t } = c[j];
      const move = up ? c[i].c - bottom : top - c[i].c;
      if (move < range[j] * 1.2) continue;
      used.add(j);
      out.push({ side: up ? "demand" : "supply", top, bottom, t, i });
    }
  };
  scan(highs, true);
  scan(lows, false);
  return out;
}

// The average range of a candle at the end of the list: how far "one normal candle" is now.
export const normalRange = (c: Candle[]) => (c.length ? averageRange(c).at(-1)! : 0);

export function findZones(c: Candle[]): Zone[] {
  return candidates(c).flatMap(({ side, top, bottom, t, i }) => {
    const up = side === "demand";
    const later = c.slice(i + 1);
    if (later.some((k) => (up ? k.c < bottom : k.c > top))) return [];
    const tested = later.some((k) => (up ? k.l <= top : k.h >= bottom));
    return [{ side, top, bottom, t, tested }];
  });
}

// For each zone price came back to: did it then move one normal candle range away (held),
// or close through the far side first (broke)? Zones still being decided are left out.
export function zoneRecord(c: Candle[]): ZoneRecord {
  const range = averageRange(c);
  const record = { held: 0, broke: 0 };
  for (const z of candidates(c, range)) {
    const up = z.side === "demand";
    const touch = c.findIndex((k, n) => n > z.i && (up ? k.l <= z.top : k.h >= z.bottom));
    if (touch < 0) continue;
    // On the touching candle itself only the close counts: its far extreme may have come before the touch.
    for (const [n, k] of c.slice(touch).entries()) {
      if (up ? k.c < z.bottom : k.c > z.top) { record.broke++; break; }
      if (!n) continue;
      if (up ? k.h >= z.top + range[touch] : k.l <= z.bottom - range[touch]) { record.held++; break; }
    }
  }
  return record;
}

export function findSweeps(c: Candle[]): Sweep[] {
  const { highs, lows } = swings(c);
  const out: Sweep[] = [];
  const check = (points: Swing[], high: boolean) => {
    for (const s of points) {
      // Only the first candle to trade past the level counts.
      const k = c.find((k, n) => n > s.i + 3 && (high ? k.h > s.p : k.l < s.p));
      if (k && (high ? k.c < s.p : k.c > s.p)) out.push({ t: k.t, p: s.p, side: high ? "high" : "low" });
    }
  };
  check(highs, true);
  check(lows, false);
  return out.sort((a, b) => a.t - b.t);
}

// Swing levels price has not traded through since: where stop orders tend to rest.
function liquidity(c: Candle[], price: number) {
  const { highs, lows } = swings(c);
  const pick = (levels: number[]) => {
    const out: number[] = [];
    for (const p of levels.sort((a, b) => Math.abs(a - price) - Math.abs(b - price)))
      if (out.every((q) => Math.abs(q - p) > price * 0.001)) out.push(p);
    return out.slice(0, 2);
  };
  return {
    above: pick(
      highs.filter((s) => s.p > price && c.slice(s.i + 1).every((k) => k.h <= s.p)).map((s) => s.p),
    ),
    below: pick(
      lows.filter((s) => s.p < price && c.slice(s.i + 1).every((k) => k.l >= s.p)).map((s) => s.p),
    ),
  };
}

// 100 = moved a full normal day's range from the open without giving any back; a bigger day
// scores above 100. Choppy = 0.
export function strength(candles: Candle[]) {
  const days = new Map<number, Candle[]>();
  for (const k of candles) {
    const d = istDay(k.t);
    const list = days.get(d);
    if (list) list.push(k);
    else days.set(d, [k]);
  }
  const span = (d: Candle[]) => Math.max(...d.map((k) => k.h)) - Math.min(...d.map((k) => k.l));
  const all = [...days.values()];
  const today = all.pop()!;
  const open = today[0].o;
  const move = today.at(-1)!.c - open;
  const held = Math.abs(move) / (span(today) || 1);
  const normal = all.reduce((sum, d) => sum + span(d), 0) / all.length;
  const choppy = today.length < 3 || held < 0.4 || !normal;
  return {
    fromOpen: (move / open) * 100,
    score: choppy ? 0 : Math.round((100 * Math.abs(move) * held) / normal),
    up: move > 0,
  };
}

const PROFILE_BINS = 14;

// Today's path from the open in percent (one point per 15 minutes), and volume traded at each price.
export function session(candles: Candle[]) {
  const day = istDay(candles.at(-1)!.t);
  const today = candles.filter((k) => istDay(k.t) === day);
  const open = today[0].o;
  const low = Math.min(...today.map((k) => k.l));
  const high = Math.max(...today.map((k) => k.h));
  const round = (n: number) => Math.round(n * 100) / 100;
  const path = [
    0,
    ...today
      .filter((_, i) => i % 3 === 2 || i === today.length - 1)
      .map((k) => round(((k.c - open) / open) * 100)),
  ];
  const hasVolume = today.some((k) => k.v);
  const bins: number[] = Array(PROFILE_BINS).fill(0);
  for (const k of today) {
    const at = ((k.h + k.l) / 2 - low) / (high - low || 1);
    bins[Math.min(PROFILE_BINS - 1, Math.floor(at * PROFILE_BINS))] += hasVolume ? (k.v ?? 0) : 1;
  }
  const most = Math.max(...bins) || 1;
  return { path, low, high, profile: bins.map((b) => round(b / most)), rvol: relativeVolume(candles) };
}

// Relative volume (RVOL): today's volume so far against the usual volume of the earlier sessions up to the same time of
// day, so 2 at 10:30 means twice the usual volume by 10:30. Usual is the median, so one block-deal day does not
// make every later day look quiet. Null without volume (indices) or without earlier sessions.
export function relativeVolume(candles: Candle[]): number | null {
  const days = new Map<number, Candle[]>();
  for (const k of candles) days.set(istDay(k.t), [...(days.get(istDay(k.t)) ?? []), k]);
  const today = [...days.values()].pop() ?? [];
  const priced = today.filter((k) => k.v);
  if (!priced.length) return null;
  // Up to the last candle with volume: a candle moved only by live prices has none yet.
  const timeOfDay = (t: number) => (t + IST) % 86400;
  const until = timeOfDay(priced.at(-1)!.t);
  const upTo = (day: Candle[]) => day.reduce((sum, k) => sum + (timeOfDay(k.t) <= until ? (k.v ?? 0) : 0), 0);
  const past = [...days.values()].slice(0, -1).map(upTo).filter((v) => v > 0).sort((a, b) => a - b);
  if (!past.length) return null;
  const mid = past.length >> 1;
  const usual = past.length % 2 ? past[mid] : (past[mid - 1] + past[mid]) / 2;
  return Math.round((upTo(today) / usual) * 100) / 100;
}

export function analyze(candles: Candle[], seconds: number, now: number): Analysis {
  const price = candles.at(-1)!.c;
  // Structure only counts finished candles, so zones don't flicker mid-bar.
  const closed = candles.filter((k) => k.t + seconds <= now);
  const zones = findZones(closed);
  const { fromOpen, score, up } = strength(candles);
  const nearest = (side: Zone["side"]) =>
    zones
      .filter((z) => z.side === side && (side === "demand" ? z.bottom <= price : z.top >= price))
      .sort((a, b) => (side === "demand" ? b.top - a.top : a.bottom - b.bottom))[0] ?? null;
  return {
    price,
    fromOpen,
    score,
    side: score ? (up ? "bull" : "bear") : null,
    zones,
    demand: nearest("demand"),
    supply: nearest("supply"),
    ...liquidity(closed, price),
    record: zoneRecord(closed),
    sweeps: findSweeps(closed),
  };
}
