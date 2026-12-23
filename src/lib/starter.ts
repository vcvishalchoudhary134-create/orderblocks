import { all, get, run } from "./db";
import type { User } from "./auth";
import type { Plan } from "./settings";

// Starter (₹99 for 30 days) is the entry plan: the day's top setups, Nifty and Bank Nifty, and a few stocks of
// the user's own choice each day. Pro opens everything. The limits are explained on the billing page only.
export const STARTER = { picksPerDay: 3, watchlist: 3, days: 30 } as const;

// On Starter: the app is open (paid_until) but no Pro plan or admin grant (full_until / plus_until) is running.
export const isStarter = (user: User, now = Date.now()) =>
  user.role !== "admin" && user.paid_until > now && user.full_until <= now && user.plus_until <= now;

// Today in India, as the key for the daily picks.
const today = () => new Date(Date.now() + 5.5 * 3600_000).toISOString().slice(0, 10);

export async function todaysPicks(userId: number) {
  const picks = (await all<{ symbol: string }>("SELECT symbol FROM starter_picks WHERE user_id = ? AND day = ? ORDER BY symbol", userId, today())).map((r) => r.symbol);
  recent.set(userId, { at: Date.now(), day: today(), picks });
  return picks;
}

// An open chart asks for its live candle every second: the picks are read from memory for a minute between reads.
const recent = new Map<number, { at: number; day: string; picks: string[] }>();
const cachedPicks = async (userId: number) => {
  const hit = recent.get(userId);
  return hit && hit.day === today() && Date.now() - hit.at < 60_000 ? hit.picks : todaysPicks(userId);
};

// Whether a Starter account may open this stock now. A new stock uses one of today's picks when one is left
// (record = true, from the chart); the live-candle poll only checks (record = false).
export async function starterMayOpen(userId: number, symbol: string, record: boolean) {
  const picks = await (record ? todaysPicks(userId) : cachedPicks(userId));
  if (picks.includes(symbol)) return true;
  if (!record || picks.length >= STARTER.picksPerDay) return false;
  await run("INSERT INTO starter_picks (user_id, day, symbol) VALUES (?, ?, ?) ON CONFLICT DO NOTHING", userId, today(), symbol);
  return (await todaysPicks(userId)).length <= STARTER.picksPerDay;
}

export const starterLimitText = `Starter opens the day's top setups and ${STARTER.picksPerDay} stocks of your choice a day. Pro opens every F&O stock.`;

// Upgrading from Starter: what was paid for Starter in the last 30 days comes off the Pro price. The Starter
// days still left end when Pro starts (endStarter), so the same days are not paid back and used as well.
export async function starterCredit(user: User, now = Date.now()) {
  if (!isStarter(user, now)) return 0;
  const paid = await get<{ amount: number }>(
    "SELECT amount FROM payments WHERE user_id = ? AND plan = 'trial' AND status = 'approved' AND created_at > ? ORDER BY id DESC LIMIT 1",
    user.id, now - STARTER.days * 86400_000,
  );
  return paid?.amount ?? 0;
}

// The price to pay for a plan after the Starter credit. Starter itself is never reduced.
export const amountDue = (plan: Plan, credit: number) => (plan.id === "trial" ? plan.amount : Math.max(1, plan.amount - credit));
