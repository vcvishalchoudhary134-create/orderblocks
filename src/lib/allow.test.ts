import assert from "node:assert/strict";
import { test } from "node:test";
import { limiter } from "./allow.ts";

test("lets a key through up to the limit, and again in the next window", () => {
  const allow = limiter(2, 1000);
  assert.deepEqual([0, 10, 20, 999, 1000, 1001, 1002].map((t) => allow(1, t)), [true, true, false, false, true, true, false]);
});

test("one member reaching the limit does not stop another", () => {
  const allow = limiter(1, 1000);
  assert.equal(allow(1, 0), true);
  assert.equal(allow(1, 1), false);
  assert.equal(allow(2, 1), true);
});

test("forgets old keys, and keeps the ones still counting", () => {
  const allow = limiter(1, 1000);
  for (let k = 0; k < 2001; k++) allow(k, 0);
  allow(5000, 900);
  assert.equal(allow(6000, 1100), true);
  assert.equal(allow(5000, 1200), false);
});
