import type { Candle, Sweep, Zone } from "./engine";

// What counts as a member alert, and how a zone alert turned out. Only type imports, so the tests can run this
// file directly. An alert: one of the stocks a member picked reaches its zone, or sweeps a level.

export type AlertRow = {
  symbol: string; index: boolean; side: "bull" | "bear" | null; score: number; price: number; fromOpen: number;
  demand: Zone | null; supply: Zone | null;
};
export type NewAlert = { key: string; symbol: string; kind: "zone" | "sweep"; side: "bull" | "bear"; text: string; detail: string; zone: Zone | null };

const SWEEP_AGE = 1800;

export function findAlerts(
  rows: AlertRow[], picks: string[], sweepOf: (symbol: string) => Sweep | undefined, day: string, now: number, atZone: number,
  say: { price: (n: number) => string; percent: (n: number) => string; distance: (at: number, z: Zone) => number },
): NewAlert[] {
  const out: NewAlert[] = [];
  for (const r of rows) {
    if (!picks.includes(r.symbol)) continue;
    const detail = `${say.percent(r.fromOpen)} today · strength ${r.score}`;
    // The zone of the stock's own side; without a side, the nearer one.
    const zone = r.side === "bull" ? r.demand : r.side === "bear" ? r.supply
      : [r.demand, r.supply].filter((z) => z !== null).sort((a, b) => say.distance(r.price, a) - say.distance(r.price, b))[0] ?? null;
    // The key says what happened, so the same event is stored once for a member.
    if (zone && say.distance(r.price, zone) <= atZone)
      out.push({
        key: `${day}:${r.symbol}:zone:${zone.side}:${zone.t}`, symbol: r.symbol, kind: "zone", side: zone.side === "demand" ? "bull" : "bear", detail, zone,
        text: `reached its ${zone.side} zone ${say.price(zone.bottom)} – ${say.price(zone.top)}`,
      });
    const sweep = sweepOf(r.symbol);
    if (sweep && now / 1000 - sweep.t < SWEEP_AGE)
      out.push({
        key: `${r.symbol}:sweep:${sweep.t}`, symbol: r.symbol, kind: "sweep", side: sweep.side === "high" ? "bear" : "bull", detail, zone: null,
        text: `swept the liquidity ${sweep.side === "high" ? "above" : "below"} ${say.price(sweep.p)} and closed back`,
      });
  }
  return out;
}

// Did the zone hold after the alert? The rule of the zone record on every chart (engine.ts zoneRecord): once price
// has touched the zone, it held when price then moved one normal candle range (`range`) away, and broke when a
// candle closed through its far side first. Null while neither has happened. Only the alert's own day counts.
export function zoneResult(candles: Candle[], alert: { at: number; up: boolean; top: number; bottom: number; range: number }, now: number): "held" | "broke" | null {
  const day = (t: number) => Math.floor((t + 19800) / 86400);
  const start = Math.floor(alert.at / 1000 / 300) * 300;
  const after = candles.filter((k) => k.t >= start && day(k.t) === day(start));
  const touch = after.findIndex((k) => (alert.up ? k.l <= alert.top : k.h >= alert.bottom));
  if (touch < 0) return null;
  for (const [n, k] of after.slice(touch).entries()) {
    // A candle that is still forming has not closed yet.
    const closed = k.t + 300 <= now / 1000;
    if (closed && (alert.up ? k.c < alert.bottom : k.c > alert.top)) return "broke";
    // The touching candle's far extreme may have come before the touch.
    if (n && (alert.up ? k.h >= alert.top + alert.range : k.l <= alert.bottom - alert.range)) return "held";
  }
  return null;
}
