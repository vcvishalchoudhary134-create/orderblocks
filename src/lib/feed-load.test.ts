import assert from "node:assert/strict";
import { test } from "node:test";
import { mergeToday, todayOf } from "./feed-merge.ts";
import { NoSlot, slot } from "./limiter.ts";

const clock = (start = 0) => {
  let t = start;
  return { now: () => t, sleep: async (ms: number) => void (t += ms) };
};

test("a call waits for its turn when that is soon", async () => {
  const c = clock();
  const calls: number[] = [];
  for (let i = 0; i < 5; i++) await slot(calls, [[1000, 2]], 5000, c);
  assert.equal(calls.at(-1), 2000);
  assert.equal(c.now(), 2000);
});

test("a call gives up at once when the wait would be too long", async () => {
  const c = clock();
  const calls = [0, 0, 0];
  await assert.rejects(slot(calls, [[1_800_000, 3]], 65_000, c), NoSlot);
  assert.equal(c.now(), 0);
  assert.equal(calls.length, 3);
});

// 09:15 IST on 29 and 30 Dec 2026.
const [d1, d2] = [Date.UTC(2026, 11, 29, 3, 45) / 1000, Date.UTC(2026, 11, 30, 3, 45) / 1000];
const k = (t: number, c: number, v = 10) => ({ t, o: c, h: c + 1, l: c - 1, c, v });

test("only the newest session is passed on", () => {
  const today = todayOf([["A", [k(d1, 1), k(d2, 2)]], ["OLD", [k(d1, 5)]], ["NONE", []]]);
  assert.deepEqual(today, { A: [k(d2, 2)] });
  assert.deepEqual(todayOf([]), {});
});

test("another server's candles replace the day, and newer prices here are kept", () => {
  const own = [k(d1, 1), k(d2, 2, 1), { t: d2 + 300, o: 3, h: 9, l: 3, c: 8, v: 0 }, k(d2 + 600, 7, 0)];
  const merged = mergeToday(own, [k(d2, 2, 50), k(d2 + 300, 4, 60)]);
  assert.deepEqual(merged, [k(d1, 1), k(d2, 2, 50), { t: d2 + 300, o: 4, h: 9, l: 3, c: 8, v: 60 }, k(d2 + 600, 7, 0)]);
});

test("a new day is added after the old sessions, and an older day changes nothing", () => {
  assert.deepEqual(mergeToday([k(d1, 1)], [k(d2, 2)]), [k(d1, 1), k(d2, 2)]);
  assert.deepEqual(mergeToday([k(d1, 1), k(d2, 2)], [k(d1, 9)]), [k(d1, 1), k(d2, 2)]);
});
