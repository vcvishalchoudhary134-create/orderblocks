import { promisify } from "node:util";
import { gunzip, gzip } from "node:zlib";
import { get, run } from "./db";
import type { Today } from "./feed-merge";

// Vercel runs several servers at once, and each used to load every stock from the price source by itself.
// Now one of them loads the prices and leaves today's candles here; the others read them. One row, about 0.3 MB.
const LEASE = 150_000;
const [zip, unzip] = [promisify(gzip), promisify(gunzip)];

const state = globalThis as unknown as { feedShareReady?: Promise<unknown> };
const ready = () =>
  (state.feedShareReady ??= run(`CREATE TABLE IF NOT EXISTS feed_share (
      id INTEGER PRIMARY KEY,
      at BIGINT NOT NULL DEFAULT 0,
      lease_until BIGINT NOT NULL DEFAULT 0,
      data TEXT NOT NULL DEFAULT ''
    )`)
    .then(() => run("ALTER TABLE feed_share ENABLE ROW LEVEL SECURITY"))
    .catch((e) => {
      state.feedShareReady = undefined;
      throw e;
    }));

// Candles newer than the ones this server has, if there are any.
export async function readShared(after: number): Promise<{ at: number; today: Today } | null> {
  await ready();
  const row = await get<{ at: number; data: string }>("SELECT at, data FROM feed_share WHERE id = 1 AND at > ? AND data <> ''", after);
  if (!row) return null;
  const packed = JSON.parse(String(await unzip(Buffer.from(row.data, "base64")))) as Record<string, number[][]>;
  return { at: row.at, today: Object.fromEntries(Object.entries(packed).map(([s, c]) => [s, c.map(([t, o, h, l, c, v]) => ({ t, o, h, l, c, v }))])) };
}

// True for the one server that should load the prices now: they are older than `maxAge` and nobody else is loading
// them. The turn ends by itself, in case that server is stopped halfway.
export async function claimRefresh(now: number, maxAge: number) {
  await ready();
  const { changes } = await run(
    `INSERT INTO feed_share (id, lease_until) VALUES (1, ?)
     ON CONFLICT (id) DO UPDATE SET lease_until = excluded.lease_until WHERE feed_share.lease_until < ? AND feed_share.at <= ?`,
    now + LEASE, now, now - maxAge,
  );
  return changes > 0;
}

export async function shareToday(at: number, today: Today) {
  const packed = Object.fromEntries(Object.entries(today).map(([s, c]) => [s, c.map((k) => [k.t, k.o, k.h, k.l, k.c, k.v ?? 0])]));
  const data = (await zip(JSON.stringify(packed))).toString("base64");
  await run("UPDATE feed_share SET at = ?, data = ?, lease_until = 0 WHERE id = 1", at, data);
}

export const endTurn = () => run("UPDATE feed_share SET lease_until = 0 WHERE id = 1");
