import { createHash } from "node:crypto";
import { all, run } from "./db";

// One place for every error, server or browser: the `issues` table, shown on the admin page.
// It stays small: the same error is one row with a count, messages are cut short, nothing older than
// KEEP_DAYS is kept, and there are never more than MAX_ROWS rows.
const KEEP_DAYS = 7;
const MAX_ROWS = 300;

export type Issue = { fingerprint: string; source: string; message: string; place: string; detail: string; count: number; first_at: number; last_at: number };

const state = globalThis as unknown as { issuesReady?: Promise<unknown>; issuesPruned?: number };

const ready = () =>
  (state.issuesReady ??= run(`CREATE TABLE IF NOT EXISTS issues (
      fingerprint TEXT PRIMARY KEY,
      source TEXT NOT NULL,
      message TEXT NOT NULL,
      place TEXT NOT NULL DEFAULT '',
      detail TEXT NOT NULL DEFAULT '',
      count INTEGER NOT NULL DEFAULT 1,
      first_at BIGINT NOT NULL,
      last_at BIGINT NOT NULL
    )`)
    .then(() => run("ALTER TABLE issues ENABLE ROW LEVEL SECURITY"))
    .catch((e) => {
      state.issuesReady = undefined;
      throw e;
    }));

const cut = (text: string, max: number) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

// Records an error. Never throws: reporting must not break the page that failed.
export async function report(source: "server" | "browser", message: string, place = "", detail = "") {
  try {
    const msg = cut(message.replace(/\s+/g, " ").trim() || "(no message)", 300);
    const where = cut(place.split("?")[0], 120);
    // Numbers and ids are left out of the fingerprint, so "row 12" and "row 13" count as the same error.
    const fingerprint = createHash("sha1").update(`${source}|${where}|${msg.replace(/\d+/g, "#")}`).digest("hex").slice(0, 16);
    const now = Date.now();
    await ready();
    await run(
      `INSERT INTO issues (fingerprint, source, message, place, detail, count, first_at, last_at) VALUES (?, ?, ?, ?, ?, 1, ?, ?)
       ON CONFLICT (fingerprint) DO UPDATE SET count = issues.count + 1, last_at = excluded.last_at, message = excluded.message, detail = excluded.detail`,
      fingerprint, source, msg, where, cut(detail, 600), now, now,
    );
    // Old and extra rows go at most once an hour per server.
    if (now - (state.issuesPruned ?? 0) > 3_600_000) {
      state.issuesPruned = now;
      await run("DELETE FROM issues WHERE last_at < ?", now - KEEP_DAYS * 86_400_000);
      await run(`DELETE FROM issues WHERE fingerprint NOT IN (SELECT fingerprint FROM issues ORDER BY last_at DESC LIMIT ${MAX_ROWS})`);
    }
  } catch (e) {
    console.error("Could not record an issue:", e instanceof Error ? e.message : e);
  }
}

const since = () => Date.now() - KEEP_DAYS * 86_400_000;

// One page of the error log, newest first. source: server | browser | "" for both.
// per and offset come from paging() in admin-data, already kept in bounds.
export async function issuesPage(opts: { source?: string; per: number; offset: number }) {
  try {
    await ready();
    const where = "last_at >= ? AND (? = '' OR source = ?)";
    const args = [since(), opts.source ?? "", opts.source ?? ""];
    const [rows, totals] = await Promise.all([
      all<Issue>(`SELECT * FROM issues WHERE ${where} ORDER BY last_at DESC LIMIT ${opts.per} OFFSET ${opts.offset}`, ...args),
      all<{ source: string; n: number; times: number }>("SELECT source, COUNT(*)::int n, COALESCE(SUM(count), 0)::int times FROM issues WHERE last_at >= ? GROUP BY 1", since()),
    ]);
    const pick = (src: string) => totals.filter((t) => !src || t.source === src);
    return {
      rows,
      total: pick(opts.source ?? "").reduce((a, t) => a + t.n, 0),
      times: totals.reduce((a, t) => a + t.times, 0),
      bySource: Object.fromEntries(totals.map((t) => [t.source, t.n])) as Record<string, number>,
    };
  } catch {
    return { rows: [] as Issue[], total: 0, times: 0, bySource: {} as Record<string, number> };
  }
}

// How many different errors in the last KEEP_DAYS, for the red dot in the admin menu.
export async function issueCount() {
  try {
    await ready();
    return (await all<{ n: number }>("SELECT COUNT(*)::int n FROM issues WHERE last_at >= ?", since()))[0]?.n ?? 0;
  } catch {
    return 0;
  }
}

export async function recentIssues(): Promise<Issue[]> {
  try {
    await ready();
    return await all<Issue>("SELECT * FROM issues WHERE last_at >= ? ORDER BY last_at DESC LIMIT 100", since());
  } catch {
    return [];
  }
}

export const clearIssues = async () => {
  await ready();
  await run("DELETE FROM issues");
};

export const clearIssue = async (fingerprint: string) => {
  await ready();
  await run("DELETE FROM issues WHERE fingerprint = ?", fingerprint.slice(0, 32));
};
