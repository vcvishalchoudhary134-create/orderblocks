import { run, transaction } from "./db";
import { track } from "./events";
import { completeOnboarding } from "./onboarding";
import { capturePayment, fetchPayment } from "./razorpay";
import { allPlans, getSettings } from "./settings";

type Db = { run: typeof run };

// A Pro payment that used the Starter credit: Starter's remaining days end now, and Pro's days count from today.
export async function endStarter(userId: number, db: Db = { run }) {
  await db.run("UPDATE users SET paid_until = LEAST(paid_until, ?) WHERE id = ?", Date.now(), userId);
}

// Adds paid days. Every plan but Starter ("trial") also adds the Pro (full) days; a "plus" plan (Pro + Telegram)
// adds the Telegram days as well.
export async function extend(userId: number, days: number, plus = false, db: Db = { run }, full = true) {
  await db.run("UPDATE users SET paid_until = GREATEST(paid_until, ?) + ? WHERE id = ?", Date.now(), days * 86400_000, userId);
  if (full) await db.run("UPDATE users SET full_until = GREATEST(full_until, ?) + ? WHERE id = ?", Date.now(), days * 86400_000, userId);
  if (plus) await db.run("UPDATE users SET plus_until = GREATEST(plus_until, ?) + ? WHERE id = ?", Date.now(), days * 86400_000, userId);
}

// Starts the plan for a Razorpay order once Razorpay confirms the money. Safe to call twice
// (the browser and the webhook may both report the same payment): only the first call changes anything.
export async function activateOrder(orderId: string, paymentId: string) {
  let payment = await fetchPayment(paymentId);
  if (payment.order_id !== orderId) throw new Error("This payment belongs to a different order.");
  if (payment.status === "authorized") payment = await capturePayment(payment);
  if (payment.status !== "captured") return false;
  const plans = allPlans(await getSettings());
  return transaction(async (db) => {
    const row = await db.get<{ id: number; user_id: number; days: number; amount: number; plan: string | null; status: string; mode: string; credit: number }>(
      "SELECT id, user_id, days, amount, plan, status, mode, credit FROM payments WHERE reference = ? AND provider = 'razorpay' FOR UPDATE", orderId,
    );
    if (!row) throw new Error("Unknown order.");
    if (row.status === "approved") return true;
    if (payment.amount !== row.amount * 100) throw new Error("The amount paid does not match the plan.");
    await db.run("UPDATE payments SET status = 'approved', payment_id = ? WHERE id = ?", payment.id, row.id);
    if (row.credit > 0) await endStarter(row.user_id, db);
    await extend(row.user_id, row.days, plans.find((p) => p.id === row.plan)?.tier === "plus", db, row.plan !== "trial");
    return { user: row.user_id, amount: row.amount, plan: row.plan, test: row.mode === "test" };
  }).then(async (done) => {
    if (done === true) return true;
    await completeOnboarding(done.user);
    await track("payment_ok", done.user, `${done.plan ?? "plan"} · ${payment.method ?? "razorpay"} · ${payment.id}${done.test ? " · TEST MODE, not revenue" : ""}`, done.test ? null : done.amount);
    return true;
  });
}
