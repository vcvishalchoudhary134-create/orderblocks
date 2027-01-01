import assert from "node:assert/strict";
import { test } from "node:test";
import { findAlerts, zoneResult, type AlertRow } from "./alert-rules.ts";

const say = { price: String, percent: (n: number) => `${n}%`, distance: (at: number, z: { side: string; top: number; bottom: number }) => (Math.max(0, z.side === "demand" ? at - z.top : z.bottom - at) / at) * 100 };
const zone = (side: "demand" | "supply", bottom: number, top: number) => ({ side, bottom, top, t: 1000, tested: false });
const row = (symbol: string, patch: Partial<AlertRow> = {}): AlertRow => ({ symbol, index: false, side: "bull", score: 50, price: 100, fromOpen: 1, demand: zone("demand", 98, 100), supply: null, ...patch });
const now = 10_000_000;
const find = (rows: AlertRow[], sweep?: { t: number; p: number; side: "high" | "low" }, picks = rows.map((r) => r.symbol)) => findAlerts(rows, picks, () => sweep, "2027-01-01", now, 0.15, say);

test("a picked stock at its zone raises one alert with a key for the day", () => {
  const [a, ...rest] = find([row("SBIN")]);
  assert.equal(rest.length, 0);
  assert.equal(a.key, "2027-01-01:SBIN:zone:demand:1000");
  assert.equal(a.text, "reached its demand zone 98 – 100");
});

test("away from its zone, or not picked: nothing", () => {
  assert.deepEqual(find([row("A", { price: 105 })]), []);
  assert.deepEqual(find([row("A"), row("B")], undefined, ["B"]).map((x) => x.symbol), ["B"]);
  assert.deepEqual(find([row("A")], undefined, []), []);
});

test("a stock without a side uses the nearer zone", () => {
  const [a] = find([row("A", { side: null, price: 109.9, supply: zone("supply", 110, 112) })]);
  assert.deepEqual([a.side, a.text], ["bear", "reached its supply zone 110 – 112"]);
});

test("a sweep counts for half an hour, and a sweep above is bearish", () => {
  const far = row("A", { demand: null });
  assert.deepEqual(find([far], { t: now / 1000 - 1900, p: 5, side: "high" }), []);
  const [a] = find([far], { t: now / 1000 - 60, p: 5, side: "high" });
  assert.deepEqual([a.kind, a.side, a.key], ["sweep", "bear", `A:sweep:${now / 1000 - 60}`]);
});

// A demand zone 98 to 100, alert at 10:00 IST, one normal candle is 2.
const t0 = Date.UTC(2027, 0, 1, 4, 30) / 1000;
const c = (n: number, l: number, h: number, close: number) => ({ t: t0 + n * 300, o: close, h, l, c: close });
const result = (list: ReturnType<typeof c>[], minutes = 60) => zoneResult(list, { at: (t0 + 60) * 1000, up: true, top: 100, bottom: 98, range: 2 }, (t0 + minutes * 60) * 1000);

test("a zone held when price touched it and moved a candle range away", () => {
  assert.equal(result([c(0, 99, 103, 100), c(1, 99.5, 101, 100)]), null);
  assert.equal(result([c(0, 99, 101, 100), c(1, 99.5, 102, 101)]), "held");
});

test("a zone broke when a finished candle closed through it, not before the close", () => {
  const list = [c(0, 99, 101, 100), c(1, 97, 100, 97.5)];
  assert.equal(result(list, 8), null);
  assert.equal(result(list, 10), "broke");
});

test("no touch, or only on another day, has no result", () => {
  assert.equal(result([c(0, 100.1, 101, 101), c(1, 100.5, 104, 103)]), null);
  assert.equal(result([c(0, 99, 101, 100), { ...c(1, 99, 105, 104), t: t0 + 86400 }], 3000), null);
});
