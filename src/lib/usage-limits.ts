// Free-plan limits, shown as progress bars at the top of every admin page.
// Supabase (database): 500 MB. Vercel Hobby: 1M requests, 1M function calls and 100 GB of traffic a month, counted
// for the whole Vercel account, not one project. The Vercel numbers come from its API (VERCEL_TOKEN), so the bars
// still work when the database does not answer. For paid plans, change the limits with the variables below.
// No local imports, so the tests can run this file directly.

export type UsageMeter = {
  key: "dbSpace" | "vercelRequests" | "vercelFunctions" | "vercelTraffic";
  label: string;
  // What it is, in plain words, and what happens at 100%.
  help: string;
  used: number;
  limit: number;
  unit: string;
  percent: number;
  // Where this month's pace ends up, in percent of the limit. Null for space, which does not reset.
  projectedPercent: number | null;
  // When the limit is reached at this pace, if that is before the reset.
  runsOutAt: number | null;
  periodStart: number;
  periodEnd: number;
};

export type UsageReport = { meters: UsageMeter[]; warnings: string[]; missing: string[]; errors: string[]; checkedAt: number };

const DAY = 86_400_000;
const limitFrom = (value: string | undefined, fallback: number) => (Number(value) > 0 ? Number(value) : fallback);

const ABOUT: Record<UsageMeter["key"], { label: string; unit: string; help: string }> = {
  dbSpace: { label: "Database space", unit: "MB", help: "Space the Supabase database uses. Over the limit, Supabase can restrict the project." },
  vercelRequests: { label: "Site requests", unit: "", help: "Every page, file and API request. Over the limit, Vercel can pause the site." },
  vercelFunctions: { label: "Server calls", unit: "", help: "Server work: scans, live prices, logins, payments. Over the limit, Vercel can pause the site." },
  vercelTraffic: { label: "Data sent", unit: "GB", help: "Data sent from the site to visitors. Over the limit, Vercel can pause the site." },
};

export function meter(key: UsageMeter["key"], used: number, limit: number, start: number, end: number, now: number): UsageMeter {
  // At least a day: most use is in market hours, so the first morning alone would give a wild pace.
  const elapsed = Math.max(now - start, DAY);
  const rate = used / elapsed;
  const runsOut = used >= limit ? now : rate > 0 ? now + (limit - used) / rate : Infinity;
  const monthly = key !== "dbSpace";
  return {
    key, ...ABOUT[key], used, limit,
    percent: Math.round((used / limit) * 1000) / 10,
    projectedPercent: monthly ? Math.round(((rate * Math.max(end - start, elapsed)) / limit) * 100) : null,
    runsOutAt: monthly && runsOut < end ? runsOut : null,
    periodStart: start,
    periodEnd: end,
  };
}

// The month being counted. VERCEL_USAGE_CYCLE_DAY is the day it resets (1 unless set).
export function period(now: number, cycleDay = 1) {
  const day = Math.min(28, Math.max(1, Math.floor(cycleDay)));
  const d = new Date(now);
  const month = d.getUTCDate() >= day ? d.getUTCMonth() : d.getUTCMonth() - 1;
  return { start: Date.UTC(d.getUTCFullYear(), month, day), end: Date.UTC(d.getUTCFullYear(), month + 1, day) };
}

type Day = Record<string, unknown>;
const total = (days: Day[], ...keys: string[]) => days.reduce((sum, d) => sum + keys.reduce((a, k) => a + (Number(d[k]) || 0), 0), 0);

export function vercelMeters(days: Day[], start: number, end: number, now: number, env: NodeJS.ProcessEnv = process.env): UsageMeter[] {
  const requests = total(days, "request_hit_count", "request_miss_count");
  const calls = total(days, "function_invocation_successful_count", "function_invocation_error_count", "function_invocation_throttle_count", "function_invocation_timeout_count");
  const gb = Math.round((total(days, "bandwidth_outgoing_bytes") / 1e9) * 100) / 100;
  return [
    meter("vercelRequests", requests, limitFrom(env.VERCEL_REQUEST_LIMIT, 1_000_000), start, end, now),
    meter("vercelFunctions", calls, limitFrom(env.VERCEL_FUNCTION_LIMIT, 1_000_000), start, end, now),
    meter("vercelTraffic", gb, limitFrom(env.VERCEL_TRAFFIC_LIMIT_GB, 100), start, end, now),
  ];
}

async function fetchVercel(token: string, now: number) {
  const { start, end } = period(now, limitFrom(process.env.VERCEL_USAGE_CYCLE_DAY, 1));
  const params = new URLSearchParams({ type: "requests", from: new Date(start).toISOString(), to: new Date(now).toISOString() });
  const team = (process.env.VERCEL_TEAM_ID ?? "").trim();
  if (team) params.set(team.startsWith("team_") ? "teamId" : "slug", team);
  const res = await fetch(`https://api.vercel.com/v2/usage?${params}`, {
    headers: { Authorization: `Bearer ${token}` },
    signal: AbortSignal.timeout(10_000),
    cache: "no-store",
  });
  if (res.status === 401 || res.status === 403) throw new Error(`Vercel refused the token (${res.status}). Check VERCEL_TOKEN and VERCEL_TEAM_ID.`);
  if (!res.ok) throw new Error(`Vercel did not give its usage numbers (${res.status}).`);
  const { data } = (await res.json()) as { data?: Day[] };
  // Without this, a changed answer would show as a reassuring 0%.
  if (!Array.isArray(data)) throw new Error("Vercel's usage answer was not understood.");
  return vercelMeters(data, start, end, now);
}

export function warningsFor(meters: UsageMeter[]) {
  return meters
    .filter((m) => m.percent >= 75 || m.runsOutAt !== null)
    .map((m) => {
      const day = m.runsOutAt && m.percent < 100 ? new Date(m.runsOutAt).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short" }) : null;
      return `${m.label} at ${Math.round(m.percent)}% of the free limit.${day ? ` At this pace it runs out on ${day}.` : ""}`;
    });
}

// One answer for 10 minutes per server instance: every admin page asks.
const CACHE = 10 * 60_000;
const store = globalThis as unknown as { usageReport?: UsageReport };

export async function usageReport(databaseMb: () => Promise<number>, databaseLimitMb: number, fresh = false): Promise<UsageReport> {
  const now = Date.now();
  if (!fresh && store.usageReport && now - store.usageReport.checkedAt < CACHE) return store.usageReport;
  const token = (process.env.VERCEL_TOKEN ?? "").trim();
  const { start, end } = period(now);
  const [db, vercel] = await Promise.allSettled([databaseMb(), token ? fetchVercel(token, now) : Promise.resolve([])]);
  const meters: UsageMeter[] = [];
  const errors: string[] = [];
  if (db.status === "fulfilled") meters.push(meter("dbSpace", db.value, databaseLimitMb, start, end, now));
  else errors.push("The database did not answer, so its size is not known.");
  if (vercel.status === "fulfilled") meters.push(...vercel.value);
  else errors.push(vercel.reason instanceof Error ? vercel.reason.message : "Vercel could not be reached.");
  const report = { meters, warnings: warningsFor(meters), missing: token ? [] : ["VERCEL_TOKEN"], errors, checkedAt: now };
  // A failed check is not kept, so the next page tries again.
  if (!errors.length) store.usageReport = report;
  return report;
}
