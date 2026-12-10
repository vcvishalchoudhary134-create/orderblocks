import assert from "node:assert/strict";
import { test } from "node:test";
import { findSweeps, findZones, resample, strength, zoneRecord, type Candle } from "./engine.ts";

const OPEN = Date.UTC(2026, 11, 3, 3, 45) / 1000; // 09:15 IST
const bars = (rows: number[][], start = OPEN): Candle[] =>
  rows.map(([o, h, l, c], i) => ({ t: start + i * 300, o, h, l, c }));

// Swing high at 103, pullback ending in a down candle (99-100.5), then a break to 105.
const rally = [
  [100, 100.5, 99.8, 100.4], [100.4, 101, 100.2, 100.9], [100.9, 102, 100.8, 101.8],
  [101.8, 103, 101.5, 102], [102, 102.2, 101, 101.2], [101.2, 101.4, 100.2, 100.4],
  [100.4, 100.5, 99, 99.4], [99.4, 102, 99.3, 101.9], [101.9, 105.2, 101.8, 105],
];
const demand = (extra: number[][]) =>
  findZones(bars([...rally, ...extra])).filter((z) => z.side === "demand");

test("last down candle before the break becomes a fresh demand zone", () => {
  const [z] = demand([[105, 106, 104.5, 105.5]]);
  assert.deepEqual([z.top, z.bottom, z.tested], [100.5, 99, false]);
});

test("returning to the zone marks it tested", () => {
  assert.equal(demand([[105, 105, 100.2, 101]])[0].tested, true);
});

test("a close through the zone removes it", () => {
  assert.equal(demand([[105, 105, 98, 98.5]]).length, 0);
});

test("falling prices mirror into a supply zone", () => {
  const flipped = rally.map(([o, h, l, c]) => [200 - o, 200 - l, 200 - h, 200 - c]);
  const [z] = findZones(bars(flipped)).filter((x) => x.side === "supply");
  assert.deepEqual([z.top, z.bottom], [101, 99.5]);
});

test("strength is high for a one-way day and zero for a choppy one", () => {
  const before = bars([[100, 102, 100, 101], [101, 102, 100, 101]], OPEN - 86400);
  const oneWay = bars([[100, 101, 100, 101], [101, 101.5, 101, 101.5], [101.5, 102, 101.5, 102]]);
  const choppy = bars([[100, 102, 100, 101], [101, 101, 99, 99.5], [99.5, 100.2, 99, 100.1]]);
  assert.equal(strength([...before, ...oneWay]).score, 100);
  assert.equal(strength([...before, ...choppy]).score, 0);
});

test("resample merges 5-minute candles into 15-minute ones", () => {
  const [k, ...rest] = resample(bars([[1, 3, 1, 2], [2, 5, 2, 4], [4, 4, 0, 1]]), 900);
  assert.deepEqual([k.o, k.h, k.l, k.c, rest.length], [1, 5, 0, 1, 0]);
});

test("a zone price bounces from counts as held, one it closes through counts as broken", () => {
  const held = bars([...rally, [105, 105, 100.2, 101], [101, 104, 100.8, 103.8]]);
  const broke = bars([...rally, [105, 105, 100.2, 101], [101, 101, 98, 98.5]]);
  assert.deepEqual(zoneRecord(held), { held: 1, broke: 0 });
  assert.deepEqual(zoneRecord(broke), { held: 0, broke: 1 });
});

test("a wick above an earlier high that closes back below is a sweep", () => {
  const swept = bars([...rally, [105, 105.5, 104, 104.2], [104.2, 104.5, 103, 103.5], [103.5, 104, 102.5, 103], [103, 103.2, 102, 102.4], [102.4, 106, 102.3, 104.5]]);
  const sweep = findSweeps(swept).find((s) => s.side === "high");
  assert.equal(sweep?.p, 105.5);
});
