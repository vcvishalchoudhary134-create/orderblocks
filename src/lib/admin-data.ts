import { all, get } from "./db";
import { eventsReady } from "./events";
import { PLAN_STEP } from "./onboarding";

// Numbers and lists for the admin pages. Amounts are in rupees, times in milliseconds.

export const DAY = 86_400_000;
const IST = 19_800_000;

// Midnight in India, today.
export const todayStart = (now = Date.now()) => now - ((now + IST) % DAY);
// The first of this month and of last month, in India.
export function monthStarts(now = Date.now()) {
  const d = new Date(now + IST);
  const thisMonth = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1) - IST;
  const lastMonth = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 1, 1) - IST;
  return { thisMonth, lastMonth };
}

// The date range from ?days= (1 = today). 0 means all time.
export const RANGES = [[1, "Today"], [7, "7 days"], [30, "30 days"], [90, "90 days"], [0, "All time"]] as const;
export const rangeStart = (days: number) => (days === 0 ? 0 : days === 1 ? todayStart() : Date.now() - days * DAY);
export const readDays = (v: unknown, fallback = 30) => {
  const n = Number(v);
  return RANGES.some(([d]) => d === n) && v !== undefined && v !== "" ? n : fallback;
};

// Page and page size from the URL, kept in bounds so a hand-made link cannot ask for
// thousands of rows or a negative page. The pages offer 25, 50 or 100 rows.
export const PER_PAGE = [25, 50, 100] as const;
export function paging(page?: unknown, per?: unknown, max = 100) {
  const size = Math.min(Math.max(1, Math.floor(Number(per)) || 25), max);
  const n = Math.min(Math.max(1, Math.floor(Number(page)) || 1), 10_000);
  return { page: n, per: size, offset: (n - 1) * size };
}
export const pagesFor = (total: number, per: number) => Math.max(1, Math.ceil(total / per));

// How long the database takes to answer, or -1 if it does not.
export async function dbLatency() {
  const started = Date.now();
  try {
    await get("SELECT 1");
    return Date.now() - started;
  } catch {
    return -1;
  }
}

// Finished onboarding: the questions answered and a plan paid for or given, now or earlier (users as u).
const ONBOARDED = `(u.role = 'admin' OR (u.onboarding IS NOT NULL AND (u.paid_until > 0 OR u.plus_until > 0
  OR EXISTS (SELECT 1 FROM payments p WHERE p.user_id = u.id AND p.status = 'approved' AND p.mode = 'live'))))`;

export async function overview() {
  await eventsReady();
  const now = Date.now();
  const today = todayStart(now);
  const { thisMonth, lastMonth } = monthStarts(now);
  return (await get<Record<string, number>>(
    `SELECT
      (SELECT COUNT(*) FROM users)::int users,
      (SELECT COUNT(*) FROM users WHERE created_at >= ?)::int new_today,
      (SELECT COUNT(*) FROM users WHERE created_at >= ?)::int new_7d,
      (SELECT COUNT(*) FROM users WHERE last_seen >= ?)::int online,
      (SELECT COUNT(*) FROM users WHERE last_seen >= ?)::int active_24h,
      (SELECT COUNT(*) FROM users WHERE paid_until > ? OR plus_until > ?)::int paying,
      (SELECT COUNT(DISTINCT user_id) FROM payments WHERE status = 'approved' AND mode = 'live')::int ever_paid,
      (SELECT COUNT(*) FROM users u WHERE ${ONBOARDED})::int onboarded,
      (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE status = 'approved' AND mode = 'live')::int revenue_all,
      (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE status = 'approved' AND mode = 'live' AND created_at >= ?)::int revenue_today,
      (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE status = 'approved' AND mode = 'live' AND created_at >= ?)::int revenue_month,
      (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE status = 'approved' AND mode = 'live' AND created_at >= ? AND created_at < ?)::int revenue_last_month,
      (SELECT COUNT(*) FROM payments WHERE status = 'approved' AND mode = 'live' AND created_at >= ?)::int payments_today,
      (SELECT COUNT(*) FROM payments WHERE status = 'pending')::int to_check,
      (SELECT COUNT(*) FROM payments WHERE provider = 'razorpay' AND mode = 'live' AND created_at >= ?)::int checkouts_7d,
      (SELECT COUNT(*) FROM payments WHERE provider = 'razorpay' AND mode = 'live' AND status = 'approved' AND created_at >= ?)::int paid_7d,
      (SELECT COUNT(*) FROM payments WHERE mode = 'test' AND status = 'approved')::int test_paid,
      (SELECT COALESCE(SUM(amount), 0) FROM payments WHERE mode = 'test' AND status = 'approved')::int test_amount,
      (SELECT COUNT(*) FROM feedback WHERE ticket = 1 AND status = 'open')::int open_tickets,
      (SELECT COUNT(*) FROM reviews WHERE approved = 0)::int reviews_waiting`,
    today, now - 7 * DAY, now - 10 * 60_000, now - DAY, now, now,
    today, thisMonth, lastMonth, thisMonth, today, now - 7 * DAY, now - 7 * DAY,
  ))!;
}

export type PaymentRow = {
  id: number; user_id: number; name: string; email: string; amount: number; days: number; plan: string | null;
  reference: string; payment_id: string | null; provider: string; status: string; note: string | null; mode: string; created_at: number;
};

// What happened to a payment, in plain words. An open Razorpay order older than 30 minutes was left unpaid.
export function outcome(p: Pick<PaymentRow, "status" | "note" | "created_at" | "provider">) {
  if (p.status === "approved") return "paid";
  if (p.status === "rejected") return "rejected";
  if (p.status === "pending") return "to check";
  if (p.note?.startsWith("Failed")) return "failed";
  return Date.now() - p.created_at > 30 * 60_000 ? "left" : "open";
}

// Payments, newest first. status: paid | failed | left | to check | all
// mode: live | test | all
export async function payments(opts: { since: number; status?: string; q?: string; provider?: string; mode?: string; page?: unknown; per?: unknown; max?: number }) {
  await eventsReady();
  const { per, offset } = paging(opts.page, opts.per, opts.max);
  const cutoff = Date.now() - 30 * 60_000;
  const where = `p.created_at >= ? AND (? = '' OR p.provider = ?) AND (? = 'all' OR p.mode = ?) AND strpos(lower(u.email || ' ' || u.name || ' ' || p.reference || ' ' || COALESCE(p.payment_id, '')), lower(?)) > 0
    AND (CASE ?
      WHEN 'paid' THEN p.status = 'approved'
      WHEN 'to check' THEN p.status = 'pending'
      WHEN 'failed' THEN p.status = 'created' AND p.note LIKE 'Failed%'
      WHEN 'left' THEN p.status = 'created' AND p.created_at < ${cutoff}
      ELSE TRUE END)`;
  const mode = opts.mode ?? "all";
  const args = [opts.since, opts.provider ?? "", opts.provider ?? "", mode, mode, opts.q ?? "", opts.status ?? "all"];
  const rows = await all<PaymentRow>(
    `SELECT p.*, u.name, u.email FROM payments p JOIN users u ON u.id = p.user_id WHERE ${where}
     ORDER BY p.id DESC LIMIT ${per} OFFSET ${offset}`, ...args,
  );
  const total = (await get<{ n: number }>(`SELECT COUNT(*)::int n FROM payments p JOIN users u ON u.id = p.user_id WHERE ${where}`, ...args))!.n;
  return { rows, total, per, pages: pagesFor(total, per) };
}

// Money in per day (India time), for the chart.
export async function revenueByDay(since: number) {
  const rows = await all<{ day: number; amount: number; count: number }>(
    `SELECT ((created_at + ${IST}) / ${DAY})::bigint AS day, SUM(amount)::int amount, COUNT(*)::int count
     FROM payments WHERE status = 'approved' AND mode = 'live' AND created_at >= ? GROUP BY 1 ORDER BY 1`, since,
  );
  return rows.map((r) => ({ ...r, day: Number(r.day) * DAY - IST }));
}

export const revenueByPlan = (since: number) =>
  all<{ plan: string; amount: number; count: number }>(
    `SELECT COALESCE(plan, 'manual') plan, SUM(amount)::int amount, COUNT(*)::int count FROM payments
     WHERE status = 'approved' AND mode = 'live' AND created_at >= ? GROUP BY 1 ORDER BY 2 DESC`, since,
  );

// The checkout funnel per plan: opened Razorpay, paid, failed, left without paying.
export async function checkoutFunnel(since: number, mode = "live") {
  await eventsReady();
  const cutoff = Date.now() - 30 * 60_000;
  return all<{ plan: string; opened: number; paid: number; failed: number; left: number; amount: number }>(
    `SELECT COALESCE(plan, 'unknown') plan, COUNT(*)::int opened,
       COUNT(*) FILTER (WHERE status = 'approved')::int paid,
       COUNT(*) FILTER (WHERE status = 'created' AND note LIKE 'Failed%')::int failed,
       COUNT(*) FILTER (WHERE status = 'created' AND (note IS NULL OR note NOT LIKE 'Failed%') AND created_at < ${cutoff})::int "left",
       COALESCE(SUM(amount) FILTER (WHERE status = 'approved'), 0)::int amount
     FROM payments WHERE provider = 'razorpay' AND (? = 'all' OR mode = ?) AND created_at >= ? GROUP BY 1 ORDER BY 2 DESC`, mode, mode, since,
  );
}

// Where people stop in the welcome questions: the step their saved draft is on, for those who have not finished.
// Accounts from before 17 Dec 2026 can have their answers saved without a payment: they stopped on the plan step.
export async function onboardingDropoff() {
  const rows = await all<{ step: number | null; n: number }>(
    `SELECT CASE WHEN u.onboarding IS NOT NULL THEN ${PLAN_STEP} ELSE (s.value::json->>'step')::int END step, COUNT(*)::int n FROM users u
     LEFT JOIN user_store s ON s.user_id = u.id AND s.key = 'onboarding-draft'
     WHERE NOT ${ONBOARDED} GROUP BY 1 ORDER BY 1 NULLS FIRST`,
  );
  return { rows, unpaid: rows.find((r) => r.step === PLAN_STEP)?.n ?? 0 };
}

export type UserRow = {
  id: number; name: string; email: string; role: string; blocked: number; paid_until: number; plus_until: number; full_until: number;
  created_at: number; last_seen: number; onboarding: string | null; draft_step: number | null; paid_total: number; payments: number;
};

// activity: online | 24h | 7d | inactive ; plan: paying | expired | never | all
export async function users(opts: { q?: string; activity?: string; plan?: string; page?: unknown; per?: unknown }) {
  await eventsReady();
  const now = Date.now();
  const { per, offset } = paging(opts.page, opts.per);
  const where = `strpos(lower(u.email || ' ' || u.name), lower(?)) > 0
    AND (CASE ? WHEN 'online' THEN u.last_seen >= ${now - 10 * 60_000} WHEN '24h' THEN u.last_seen >= ${now - DAY}
      WHEN '7d' THEN u.last_seen >= ${now - 7 * DAY} WHEN 'inactive' THEN u.last_seen < ${now - 7 * DAY} ELSE TRUE END)
    AND (CASE ? WHEN 'paying' THEN (u.paid_until > ${now} OR u.plus_until > ${now})
      WHEN 'expired' THEN u.paid_until > 0 AND u.paid_until <= ${now} AND u.plus_until <= ${now}
      WHEN 'never' THEN u.paid_until = 0 AND u.plus_until = 0 ELSE TRUE END)`;
  const args = [opts.q ?? "", opts.activity ?? "all", opts.plan ?? "all"];
  const rows = await all<UserRow>(
    `SELECT u.id, u.name, u.email, u.role, u.blocked, u.paid_until, u.plus_until, u.full_until, u.created_at, u.last_seen, u.onboarding,
       (SELECT (s.value::json->>'step')::int FROM user_store s WHERE s.user_id = u.id AND s.key = 'onboarding-draft') draft_step,
       (SELECT COALESCE(SUM(amount), 0)::int FROM payments p WHERE p.user_id = u.id AND p.status = 'approved' AND p.mode = 'live') paid_total,
       (SELECT COUNT(*)::int FROM payments p WHERE p.user_id = u.id AND p.status = 'approved' AND p.mode = 'live') payments
     FROM users u WHERE ${where} ORDER BY u.id DESC LIMIT ${per} OFFSET ${offset}`, ...args,
  );
  const total = (await get<{ n: number }>(`SELECT COUNT(*)::int n FROM users u WHERE ${where}`, ...args))!.n;
  return { rows, total, per, pages: pagesFor(total, per) };
}

export const USER_PAYMENTS = 20;

export async function userDetail(id: number) {
  await eventsReady();
  const user = await get<UserRow & { telegram_id: number | null; draft: string | null }>(
    `SELECT u.*, (SELECT s.value FROM user_store s WHERE s.user_id = u.id AND s.key = 'onboarding-draft') draft,
        (SELECT (s.value::json->>'step')::int FROM user_store s WHERE s.user_id = u.id AND s.key = 'onboarding-draft') draft_step,
       (SELECT COALESCE(SUM(amount), 0)::int FROM payments p WHERE p.user_id = u.id AND p.status = 'approved' AND p.mode = 'live') paid_total,
       (SELECT COUNT(*)::int FROM payments p WHERE p.user_id = u.id AND p.status = 'approved' AND p.mode = 'live') payments
     FROM users u WHERE u.id = ?`, id,
  );
  if (!user) return null;
  // Each list is capped; the payments link to the full list on the revenue page.
  const [pays, payCount, watch, store, notes, review] = await Promise.all([
    all<PaymentRow>(`SELECT p.*, '' name, '' email FROM payments p WHERE p.user_id = ? ORDER BY p.id DESC LIMIT ${USER_PAYMENTS}`, id),
    get<{ n: number }>("SELECT COUNT(*)::int n FROM payments WHERE user_id = ?", id),
    all<{ symbol: string }>("SELECT symbol FROM watchlist WHERE user_id = ? ORDER BY symbol LIMIT 300", id),
    all<{ key: string; size: number }>("SELECT key, length(value)::int size FROM user_store WHERE user_id = ? ORDER BY key LIMIT 50", id),
    all<{ id: number; kind: string; message: string; status: string; ticket: number; created_at: number }>("SELECT id, kind, message, status, ticket, created_at FROM feedback WHERE user_id = ? ORDER BY id DESC LIMIT 20", id),
    get<{ text: string; approved: number }>("SELECT text, approved FROM reviews WHERE user_id = ?", id),
  ]);
  return { user, pays, payCount: payCount?.n ?? 0, watch, store, notes, review };
}
