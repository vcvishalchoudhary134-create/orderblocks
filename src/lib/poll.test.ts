import assert from "node:assert/strict";
import { test } from "node:test";
import { closedWait } from "./poll.ts";

const ist = (text: string) => Date.parse(`${text}+05:30`);
const next = (text: string) => new Date(ist(text) + closedWait(ist(text))).toISOString();

test("a closed market is asked again at the next open", () => {
  assert.equal(next("2026-12-30T08:00:00"), new Date(ist("2026-12-30T09:15:05")).toISOString());
  assert.equal(next("2026-12-30T20:00:00"), new Date(ist("2026-12-31T09:15:05")).toISOString());
  // Friday evening and Sunday wait for Monday.
  assert.equal(next("2027-01-01T20:00:00"), new Date(ist("2027-01-04T09:15:05")).toISOString());
  assert.equal(next("2027-01-03T12:00:00"), new Date(ist("2027-01-04T09:15:05")).toISOString());
});

test("just after the close it checks every 10 minutes for the last candle", () => {
  assert.equal(closedWait(ist("2026-12-30T15:40:00")), 600_000);
});
