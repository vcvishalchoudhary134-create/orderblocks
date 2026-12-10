import { after } from "next/server";
import { get, run } from "./db";
import { eventsReady } from "./events";

// Keeps the database under the Supabase free plan's 500 MB.
//
// Every 6 hours it deletes logs and leftovers that nobody needs any more. It never deletes
// people, money (paid, pending or rejected payments), feedback, reviews or saved journals.
// If the database still grows past SQUEEZE_MB, it keeps much less history. Past FULL_MB,
// people cannot save more journal data online (their browser copy is untouched) until the
// size comes down. Postgres reuses the space of deleted rows, so the size stops growing
// rather than shrinking straight away.

export const LIMIT_MB = 500;
const SQUEEZE_MB = 400;
const FULL_MB = 450;
const EVERY = 6 * 3_600_000;
const DAY = 86_400_000;

// How long each kind of row is kept, normally and when the database is nearly full.
const KEEP = {
  events: [180, 30], // the admin activity log
  telegram: [7, 2], // "already sent" markers; the keys carry the day, so old ones are never needed
  drafts: [60, 14], // half-filled welcome forms
  checkouts: [365, 30], // Razorpay windows opened and never paid
} as const;

export type Housekeeping = { last_at: number; size_mb: number; deleted: number; squeezed: number };

const state = globalThis as unknown as { hkReady?: Promise<unknown>; hkNext?: number; dbFull?: boolean; dbFullAt?: number };

const ready = () =>
  (state.hkReady ??= run(`CREATE TABLE IF NOT EXISTS housekeeping (
      id INTEGER PRIMARY KEY,
      last_at BIGINT NOT NULL DEFAULT 0,
      size_mb INTEGER NOT NULL DEFAULT 0,
      deleted INTEGER NOT NULL DEFAULT 0,
      squeezed INTEGER NOT NULL DEFAULT 0
    )`)
    .then(() => run("ALTER TABLE housekeeping ENABLE ROW LEVEL SECURITY"))
    .then(() => run("INSERT INTO housekeeping (id) VALUES (1) ON CONFLICT DO NOTHING"))
    .catch((e) => {
      state.hkReady = undefined;
      throw e;
    }));

export async function databaseMb() {
  const row = await get<{ mb: number }>("SELECT (pg_database_size(current_database()) / 1048576)::int mb");
  return row?.mb ?? 0;
}

async function prune(level: 0 | 1, now: number) {
  const ago = (key: keyof typeof KEEP) => now - KEEP[key][level] * DAY;
  const counts = await Promise.all([
    run("DELETE FROM events WHERE created_at < ?", ago("events")),
    run("DELETE FROM telegram_sent WHERE at < ?", ago("telegram")),
    run("DELETE FROM user_store WHERE key = 'onboarding-draft' AND updated_at < ?", ago("drafts")),
    run("DELETE FROM payments WHERE status = 'created' AND created_at < ?", ago("checkouts")),
    level ? run("DELETE FROM issues WHERE last_at < ?", now - DAY) : Promise.resolve({ changes: 0 }),
  ]);
  return counts.reduce((a, r) => a + r.changes, 0);
}

// Runs the cleanup if it is due. Only one server instance wins each 6-hour slot.
export async function housekeep(force = false) {
  const now = Date.now();
  await ready();
  await eventsReady();
  const claimed = await run("UPDATE housekeeping SET last_at = ? WHERE id = 1 AND last_at < ?", now, force ? now : now - EVERY);
  if (!claimed.changes) return null;
  let deleted = await prune(0, now);
  let size = await databaseMb();
  let squeezed = 0;
  if (size >= SQUEEZE_MB) {
    deleted += await prune(1, now);
    size = await databaseMb();
    squeezed = 1;
    console.warn(`Database at ${size} MB of ${LIMIT_MB} MB: kept less history.`);
  }
  state.dbFull = size >= FULL_MB;
  state.dbFullAt = Date.now();
  await run("UPDATE housekeeping SET size_mb = ?, deleted = ?, squeezed = ? WHERE id = 1", size, deleted, squeezed);
  return { size, deleted, squeezed };
}

// Called on signed-in page loads. Checks a timer in memory first, so it costs nothing
// most of the time, and does the work after the page has been sent.
export function housekeepSoon() {
  const now = Date.now();
  if (now < (state.hkNext ?? 0)) return;
  state.hkNext = now + 30 * 60_000;
  try {
    after(() => housekeep().catch((e) => console.error("Cleanup failed:", e instanceof Error ? e.message : e)));
  } catch {
    // Outside a request; the next page load will do it.
  }
}

// True when the database is nearly full and new journal data should not be saved online.
export async function databaseFull() {
  if (state.dbFull !== undefined && Date.now() - (state.dbFullAt ?? 0) < 10 * 60_000) return state.dbFull;
  try {
    await ready();
    const row = await get<{ size_mb: number }>("SELECT size_mb FROM housekeeping WHERE id = 1");
    state.dbFull = (row?.size_mb ?? 0) >= FULL_MB;
    state.dbFullAt = Date.now();
  } catch {
    state.dbFull = false;
  }
  return state.dbFull;
}

export async function lastHousekeeping() {
  try {
    await ready();
    return (await get<Housekeeping>("SELECT last_at, size_mb, deleted, squeezed FROM housekeeping WHERE id = 1")) ?? null;
  } catch {
    return null;
  }
}
