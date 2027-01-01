import assert from "node:assert/strict";
import { test } from "node:test";
import { meter, period, usageReport, vercelMeters, warningsFor } from "./usage-limits.ts";

const DAY = 86_400_000;
const start = Date.UTC(2026, 11, 1);
const end = Date.UTC(2027, 0, 1);

test("a month's pace says where it ends and when it runs out", () => {
  const m = meter("vercelFunctions", 500_000, 1_000_000, start, end, start + 10 * DAY);
  assert.equal(m.percent, 50);
  assert.equal(m.projectedPercent, 155);
  assert.equal(m.runsOutAt, start + 20 * DAY);
  assert.match(warningsFor([m])[0], /Server calls at 50%.*21 Dec/);
});

test("a busy first morning is not taken for the whole month", () => {
  const m = meter("vercelRequests", 26_000, 1_000_000, start, end, start + 9 * 3_600_000);
  assert.equal(m.projectedPercent, 81);
  assert.equal(m.runsOutAt, null);
});

test("a slow pace does not run out or warn", () => {
  const m = meter("vercelRequests", 100_000, 1_000_000, start, end, start + 15 * DAY);
  assert.equal(m.runsOutAt, null);
  assert.deepEqual(warningsFor([m]), []);
});

test("database space has no monthly pace", () => {
  const m = meter("dbSpace", 400, 500, start, end, start + DAY);
  assert.equal(m.projectedPercent, null);
  assert.equal(m.runsOutAt, null);
  assert.equal(warningsFor([m]).length, 1);
});

test("the period follows the reset day, also across a new year", () => {
  assert.deepEqual(period(Date.UTC(2026, 11, 30)), { start, end });
  assert.deepEqual(period(Date.UTC(2027, 0, 5), 10), { start: Date.UTC(2026, 11, 10), end: Date.UTC(2027, 0, 10) });
});

test("Vercel days are added up, with failed calls counted", () => {
  const day = { request_hit_count: 10, request_miss_count: 5, function_invocation_successful_count: 3, function_invocation_error_count: 1, bandwidth_outgoing_bytes: 2e9 };
  const [requests, calls, traffic] = vercelMeters([day, day], start, end, start + DAY, {} as NodeJS.ProcessEnv);
  assert.deepEqual([requests.used, calls.used, traffic.used], [30, 8, 4]);
});

test("a missing token or a dead database is said, not shown as 0%", async () => {
  delete process.env.VERCEL_TOKEN;
  const report = await usageReport(() => Promise.reject(new Error("down")), 500, true);
  assert.deepEqual(report.meters, []);
  assert.deepEqual(report.missing, ["VERCEL_TOKEN"]);
  assert.equal(report.errors.length, 1);
});
