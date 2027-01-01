"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { currentUser, isPaid, requireAdmin, requireUser, viewedUser } from "@/lib/auth";
import { get, run, transaction } from "@/lib/db";
import { checkPassword } from "@/lib/password";
import { cleanAnswers, completeOnboarding, PLAN_STEP, saveOnboarding } from "@/lib/onboarding";
import { activateOrder, endStarter, extend } from "@/lib/payments";
import { amountDue, STARTER, starterCredit } from "@/lib/starter";
import { createOrder, paymentMode, razorpayKeyId, razorpayReady } from "@/lib/razorpay";
import { adminClient, authClient } from "@/lib/supabase";
import { allPlans, getSettings, rupees, type Plan } from "@/lib/settings";
import { SITE } from "@/content/site";
import { eventsReady, track } from "@/lib/events";

export type Message = { ok: boolean; text: string } | null;

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const fail = (message: string): Message => ({ ok: false, text: message });
const nextPath = (form: FormData) => {
  const next = text(form, "next");
  return /^\/[a-z/]*$/.test(next) && !next.startsWith("//") ? next : "/app/home";
};

// Failed sign-ins per email, held in memory: 10 in 15 minutes. Supabase limits attempts as well.
const failures = new Map<string, number[]>();
const recent = (email: string) => (failures.get(email) ?? []).filter((t) => t > Date.now() - 900_000);

// Where links in sign-up and password emails lead back to.
const origin = async () => {
  const h = await headers();
  return process.env.SITE_URL ?? `${h.get("x-forwarded-proto") ?? "http"}://${h.get("host")}`;
};

const idOf = async (authId: string) => (await get<{ id: number }>("SELECT id FROM users WHERE auth_id = ?", authId))?.id ?? null;

export async function register(_: Message, form: FormData): Promise<Message> {
  const [name, email, password] = [text(form, "name"), text(form, "email").toLowerCase(), String(form.get("password") ?? "")];
  if (!name || name.length > 80) return fail("Enter your name.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return fail("Enter a valid email address.");
  if (password.length < 8 || password.length > 200) return fail("Use a password of at least 8 characters.");
  // An account from before Supabase Auth: Supabase doesn't know it yet.
  if (await get("SELECT 1 FROM users WHERE email = ? AND auth_id IS NULL AND legacy_password IS NOT NULL", email))
    return fail("An account with this email already exists. Sign in instead.");
  const supabase = await authClient();
  const { data, error } = await supabase.auth.signUp({
    email, password,
    options: { data: { name }, emailRedirectTo: `${await origin()}/auth/callback?next=${encodeURIComponent(nextPath(form))}` },
  });
  if (error) return fail(error.code === "user_already_exists" ? "An account with this email already exists. Sign in instead." : error.message);
  // For an email that already has a confirmed account, Supabase reports no error and sends no email: it returns a
  // stand-in user without identities. Saying "we sent a link" would leave the person waiting for nothing.
  if (data.user && !data.user.identities?.length) return fail("An account with this email already exists. Sign in instead, or use Forgot password.");
  if (data.user) await track("signup", await idOf(data.user.id), "email");
  // With email confirmation on, there is no session until the link in the email is opened.
  if (!data.session) return { ok: true, text: `Almost done. We sent a link to ${email}. Open it to confirm your email, then you're in.` };
  redirect(nextPath(form));
}

// An account from before Supabase Auth: checks the old password once, then moves it to Supabase.
async function moveOldAccount(email: string, password: string) {
  const old = await get<{ id: number; auth_id: string | null; name: string; legacy_password: string }>(
    "SELECT id, auth_id, name, legacy_password FROM users WHERE email = ? AND legacy_password IS NOT NULL AND blocked = 0", email,
  );
  if (!old || !(await checkPassword(password, old.legacy_password))) return false;
  const admin = adminClient();
  const { error } = old.auth_id
    ? await admin.auth.admin.updateUserById(old.auth_id, { password, email_confirm: true })
    : await admin.auth.admin.createUser({ email, password, email_confirm: true, user_metadata: { name: old.name } });
  if (error) return false;
  await run("UPDATE users SET legacy_password = NULL WHERE id = ?", old.id);
  return true;
}

export async function login(_: Message, form: FormData): Promise<Message> {
  const email = text(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "").slice(0, 200);
  if (recent(email).length >= 10) return fail("Too many attempts. Try again in 15 minutes.");
  const supabase = await authClient();
  let { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error?.code === "email_not_confirmed") return fail("Confirm your email first: open the link we sent you. Check spam too.");
  if (error && (await moveOldAccount(email, password))) ({ data, error } = await supabase.auth.signInWithPassword({ email, password }));
  if (error || !data.user) {
    failures.set(email, [...recent(email), Date.now()]);
    return fail("Email or password is wrong.");
  }
  if (await get("SELECT 1 FROM users WHERE auth_id = ? AND blocked = 1", data.user.id)) {
    await supabase.auth.signOut();
    return fail("This account is blocked.");
  }
  failures.delete(email);
  await track("login", await idOf(data.user.id), "email");
  redirect(nextPath(form));
}

export async function logout() {
  // Signing out of an account an admin has open only closes it; the admin's own sign-in stays.
  if (await viewedUser()) return stopViewing();
  await (await authClient()).auth.signOut();
  redirect("/");
}

// Sends a reset link. The reply is the same whether or not the email has an account.
export async function forgotPassword(_: Message, form: FormData): Promise<Message> {
  const email = text(form, "email").toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return fail("Enter a valid email address.");
  if (recent(`reset:${email}`).length >= 3) return fail("We already sent a few links. Try again in 15 minutes.");
  failures.set(`reset:${email}`, [...recent(`reset:${email}`), Date.now()]);
  // An old account has no Supabase login yet: give it one (with a random password) so the reset link works.
  const old = await get<{ name: string }>("SELECT name FROM users WHERE email = ? AND auth_id IS NULL AND blocked = 0", email);
  if (old) await adminClient().auth.admin.createUser({ email, email_confirm: true, user_metadata: { name: old.name }, password: randomBytes(24).toString("hex") });
  await (await authClient()).auth.resetPasswordForEmail(email, { redirectTo: `${await origin()}/auth/callback?next=/reset-password` });
  return { ok: true, text: `If ${email} has an account, a reset link is on its way. Check spam too.` };
}

// After the reset link: the person is signed in and chooses a new password.
export async function resetPassword(_: Message, form: FormData): Promise<Message> {
  const password = String(form.get("password") ?? "");
  if (password.length < 8 || password.length > 200) return fail("Use a password of at least 8 characters.");
  if (password !== String(form.get("confirm") ?? "")) return fail("The two passwords don't match.");
  const supabase = await authClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) return fail(error.code === "same_password" ? "Choose a password different from the old one." : "This reset link has expired. Ask for a new one.");
  const { data } = await supabase.auth.getUser();
  if (data.user) await run("UPDATE users SET legacy_password = NULL WHERE auth_id = ?", data.user.id);
  redirect("/app/home");
}

export async function submitPayment(_: Message, form: FormData): Promise<Message> {
  const user = await requireUser("/checkout");
  const settings = await getSettings();
  if (!settings.upi) return fail("Payments are not open yet.");
  const plan = allPlans(settings).find((p) => p.id === text(form, "plan"));
  if (!plan) return fail("Choose a plan.");
  const reference = text(form, "reference");
  if (!/^\d{12}$/.test(reference)) return fail("Enter the 12-digit UPI reference number from your payment app.");
  await eventsReady();
  const credit = plan.id === "trial" ? 0 : await starterCredit(user);
  const result = await run(
    "INSERT INTO payments (user_id, days, amount, reference, created_at, plan, credit) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING",
    user.id, plan.days, amountDue(plan, credit), reference, Date.now(), plan.id, plan.amount - amountDue(plan, credit),
  );
  if (!result.changes) return fail("This reference number was already submitted.");
  revalidatePath("/admin");
  return { ok: true, text: "Received. Your plan starts once we have checked the payment." };
}

// What Razorpay is told about a payment. The description shows in Checkout, on the receipt and in the dashboard;
// the notes are stored on the order (Razorpay: at most 15 notes of 256 characters each).
function paymentDetails(plan: Plan, due: number, user: { id: number; name: string; email: string }) {
  const credit = plan.amount - due;
  const tier = plan.id === "trial" ? "Starter" : plan.tier === "plus" ? "Pro + Telegram" : "Pro";
  const what = plan.id === "trial"
    ? `the day's top setups, Nifty and Bank Nifty, and ${STARTER.picksPerDay} stocks of your choice a day`
    : plan.tier === "plus"
      ? "every NSE F&O stock, order block charts, market map, journal and tools, plus the members' Telegram group and zone alerts"
      : "every NSE F&O stock, order block charts, market map, journal and tools";
  const price = credit > 0 ? `${rupees(plan.amount)} minus ${rupees(credit)} Starter credit = ${rupees(due)}` : rupees(due);
  const description = `${SITE.name} ${tier}, ${plan.days} days: ${what}. ${price}, one-time payment, no autopay.`.slice(0, 255);
  const notes: Record<string, string> = {
    site: SITE.name,
    user: String(user.id),
    name: user.name.slice(0, 256),
    email: user.email.slice(0, 256),
    plan: plan.id,
    plan_name: `${tier} (${plan.name})`,
    days: String(plan.days),
    list_price: String(plan.amount),
    starter_credit: String(credit),
    amount: String(due),
    includes: what.slice(0, 256),
    mode: paymentMode(),
  };
  return { description, notes };
}

// Razorpay: makes an order for the chosen plan. The browser then opens Razorpay Checkout with it.
export async function startRazorpay(planId: string) {
  const user = await requireUser("/checkout");
  if (!razorpayReady()) return { error: "Online payments are not set up yet." };
  const plan = allPlans(await getSettings()).find((p) => p.id === planId);
  if (!plan) return { error: "Choose a plan." };
  try {
    await eventsReady();
    const due = amountDue(plan, plan.id === "trial" ? 0 : await starterCredit(user));
    const { description, notes } = paymentDetails(plan, due, user);
    const order = await createOrder(due, `u${user.id}-${Date.now()}`, notes);
    await run(
      "INSERT INTO payments (user_id, days, amount, reference, status, created_at, plan, provider, mode, credit) VALUES (?, ?, ?, ?, 'created', ?, ?, 'razorpay', ?, ?)",
      user.id, plan.days, due, order.id, Date.now(), plan.id, paymentMode(), plan.amount - due,
    );
    await track("checkout_open", user.id, `${plan.name}${plan.amount > due ? `, Starter credit ₹${plan.amount - due}` : ""}${paymentMode() === "test" ? " (test mode)" : ""}`, due);
    return { order: order.id, amount: order.amount, key: razorpayKeyId(), plan: plan.name, description, name: user.name, email: user.email };
  } catch {
    return { error: "Could not start the payment. Please try again." };
  }
}

// After Checkout: checks Razorpay's signature, then confirms the payment with Razorpay and starts the plan.
export async function confirmRazorpay(orderId: string, paymentId: string, signature: string): Promise<Message> {
  const user = await requireUser("/checkout");
  const { checkoutSignatureOk } = await import("@/lib/razorpay");
  const mine = await get("SELECT 1 FROM payments WHERE reference = ? AND user_id = ? AND provider = 'razorpay'", orderId, user.id);
  if (!mine || !checkoutSignatureOk(orderId, paymentId, signature)) return fail("We could not verify this payment. If money left your account, contact us.");
  try {
    if (!(await activateOrder(orderId, paymentId))) return fail("The payment is not complete yet. If money left your account, it will start within a few minutes.");
  } catch {
    return fail("We could not confirm this payment. If money left your account, contact us with the payment ID.");
  }
  revalidatePath("/checkout");
  revalidatePath("/app/account");
  return { ok: true, text: "Payment received. Your plan is active." };
}

export async function submitReview(_: Message, form: FormData): Promise<Message> {
  const user = await requireUser("/app/account");
  const review = text(form, "review");
  if (review.length < 10 || review.length > 600) return fail("Write between 10 and 600 characters.");
  await run(
    `INSERT INTO reviews (user_id, text, created_at) VALUES (?, ?, ?)
     ON CONFLICT (user_id) DO UPDATE SET text = excluded.text, approved = 0, created_at = excluded.created_at`,
    user.id, review, Date.now(),
  );
  // A changed review waits for approval again, so the public pages must drop the old one.
  revalidatePath("/", "layout");
  return { ok: true, text: "Thank you. It will appear after we have read it." };
}

export async function decidePayment(form: FormData) {
  await requireAdmin();
  const id = Number(form.get("id"));
  const approve = form.get("decision") === "approve";
  const plans = allPlans(await getSettings());
  await eventsReady();
  const started = await transaction(async (db) => {
    // FOR UPDATE: two clicks at once cannot both approve it.
    const payment = await db.get<{ user_id: number; days: number; plan: string | null; credit: number }>(
      "SELECT user_id, days, plan, credit FROM payments WHERE id = ? AND status = 'pending' FOR UPDATE", id,
    );
    if (!payment) return;
    await db.run("UPDATE payments SET status = ? WHERE id = ?", approve ? "approved" : "rejected", id);
    await track("admin", payment.user_id, `${approve ? "Approved" : "Rejected"} UPI payment #${id}`);
    if (!approve) return;
    if (payment.credit > 0) await endStarter(payment.user_id, db);
    await extend(payment.user_id, payment.days, plans.find((p) => p.id === payment.plan)?.tier === "plus", db, payment.plan !== "trial");
    return payment.user_id;
  });
  if (started) await completeOnboarding(started);
  revalidatePath("/admin");
}

export async function changeUser(form: FormData) {
  const admin = await requireAdmin();
  const id = Number(form.get("id"));
  const change = form.get("change");
  if (change === "month") await extend(id, 30);
  if (change === "year") await extend(id, 365);
  if (change === "plus") await extend(id, 30, true);
  if (change === "month" || change === "year" || change === "plus") await completeOnboarding(id);
  if (change === "end") await run("UPDATE users SET paid_until = 0, plus_until = 0, full_until = 0 WHERE id = ?", id);
  if (change === "block" || change === "unblock") {
    const block = change === "block";
    const row = await get<{ auth_id: string | null }>("SELECT auth_id FROM users WHERE id = ?", id);
    await run("UPDATE users SET blocked = ? WHERE id = ?", block ? 1 : 0, id);
    // Supabase also refuses their sign-in, and their session cannot be refreshed.
    if (row?.auth_id) await adminClient().auth.admin.updateUserById(row.auth_id, { ban_duration: block ? "876000h" : "none" });
  }
  const what: Record<string, string> = { month: "Gave 1 month of Pro", year: "Gave 1 year of Pro", plus: "Gave 1 month of Pro + Telegram", end: "Ended the plan", block: "Blocked the account", unblock: "Unblocked the account" };
  if (typeof change === "string" && what[change]) await track("admin", id, `${what[change]} (by ${admin.name})`);
  revalidatePath("/admin");
}

// The last moment, in India, of a date from a date field. Empty means no plan; null means not a date.
const endOfDay = (value: string) => {
  if (!value) return 0;
  const at = /^\d{4}-\d{2}-\d{2}$/.test(value) ? Date.parse(`${value}T23:59:59+05:30`) : NaN;
  return Number.isFinite(at) ? at : null;
};
const istDate = (ms: number) => (ms ? new Date(ms + 19_800_000).toISOString().slice(0, 10) : "");

// Admin: changes a user's name, email and plan dates.
export async function editUser(_: Message, form: FormData): Promise<Message> {
  const admin = await requireAdmin();
  const id = Number(form.get("id"));
  const user = Number.isSafeInteger(id)
    ? await get<{ auth_id: string | null; name: string; email: string; paid_until: number; plus_until: number; full_until: number }>("SELECT auth_id, name, email, paid_until, plus_until, full_until FROM users WHERE id = ?", id)
    : undefined;
  if (!user) return fail("This user no longer exists.");
  const name = text(form, "name");
  const email = text(form, "email").toLowerCase();
  if (!name || name.length > 80) return fail("Write a name of up to 80 characters.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) return fail("That email address does not look right.");
  // The plan and its last day. Each plan includes the ones below it: Starter opens the app (paid_until), Pro every
  // stock and tool (full_until), Pro + Telegram the alerts as well (plus_until).
  const now = Date.now();
  const plan = text(form, "plan");
  const names: Record<string, string> = { none: "No plan", starter: "Starter", pro: "Pro", plus: "Pro + Telegram" };
  if (!names[plan]) return fail("Choose a plan.");
  const before = user.plus_until > now ? "plus" : user.full_until > now ? "pro" : user.paid_until > now ? "starter" : "none";
  const old = { none: 0, starter: user.paid_until, pro: user.full_until, plus: user.plus_until }[before] ?? 0;
  const end = plan === "none" ? 0 : endOfDay(text(form, "until"));
  if (end === null || (plan !== "none" && end <= now)) return fail("Pick an end date from today on.");
  // Left as it was: the exact times stay.
  const same = plan === before && (plan === "none" || text(form, "until") === istDate(old));
  const [paid, full, plus] = same ? [user.paid_until, user.full_until, user.plus_until] : [end, plan === "pro" || plan === "plus" ? end : 0, plan === "plus" ? end : 0];
  if (email !== user.email) {
    if (await get("SELECT 1 FROM users WHERE email = ? AND id <> ?", email, id)) return fail("Another account already uses this email.");
    // The sign-in email lives in Supabase Auth; change it there first, so the two never disagree.
    if (user.auth_id) {
      const { error } = await adminClient().auth.admin.updateUserById(user.auth_id, { email, email_confirm: true });
      if (error) return fail(`The sign-in email could not be changed: ${error.message}`);
    }
  }
  await run("UPDATE users SET name = ?, email = ?, paid_until = ?, full_until = ?, plus_until = ? WHERE id = ?", name, email, paid, full, plus, id);
  // Someone given a plan must not be held at the welcome questions, which end on the payment.
  if (!same && plan !== "none") await completeOnboarding(id);
  const changed = [name !== user.name && "name", email !== user.email && "email", !same && `plan: ${names[plan]}${end ? ` until ${istDate(end)}` : ""}`].filter(Boolean);
  if (changed.length) await track("admin", id, `Edited ${changed.join(", ")} (by ${admin.name})`);
  revalidatePath("/", "layout"); // their review may be on the public pages
  return { ok: true, text: "Saved." };
}

// Admin: deletes an account for good, with its sign-in, journal, watchlist, tickets and payments. Real payments are copied
// to deleted_payments first, so the money can still be traced.
export async function deleteUser(_: Message, form: FormData): Promise<Message> {
  const admin = await requireAdmin();
  const id = Number(form.get("id"));
  if (text(form, "confirm").toLowerCase() !== "delete") return fail("Type delete to confirm.");
  const user = Number.isSafeInteger(id) ? await get<{ auth_id: string | null; role: string }>("SELECT auth_id, role FROM users WHERE id = ?", id) : undefined;
  if (!user) return fail("This user no longer exists.");
  if (user.role === "admin") return fail("An admin account cannot be deleted here.");
  await eventsReady();
  // A checkout open right now could still be paid, and that money would then belong to nobody.
  if (await get("SELECT 1 FROM payments WHERE user_id = ? AND mode = 'live' AND status = 'created' AND created_at > ? LIMIT 1", id, Date.now() - 30 * 60_000))
    return fail("This user opened a payment in the last 30 minutes. Try again a little later.");
  await run("CREATE TABLE IF NOT EXISTS deleted_payments (id BIGINT PRIMARY KEY, user_id BIGINT NOT NULL, deleted_at BIGINT NOT NULL, record TEXT NOT NULL)");
  await run("ALTER TABLE deleted_payments ENABLE ROW LEVEL SECURITY");
  const kept = await run(
    `INSERT INTO deleted_payments (id, user_id, deleted_at, record) SELECT id, user_id, ?::bigint, row_to_json(payments)::text FROM payments
     WHERE user_id = ? AND mode = 'live' AND status <> 'created' ON CONFLICT (id) DO NOTHING`, Date.now(), id,
  );
  if (user.auth_id) {
    const { error } = await adminClient().auth.admin.deleteUser(user.auth_id);
    if (error && error.status !== 404) return fail(`The sign-in could not be deleted, so nothing was: ${error.message}`);
  }
  await run("DELETE FROM users WHERE id = ?", id);
  await track("admin", null, `Deleted account #${id}${kept.changes ? `, ${kept.changes} payment record${kept.changes === 1 ? "" : "s"} kept` : ""} (by ${admin.name})`);
  revalidatePath("/", "layout");
  return { ok: true, text: "Deleted." };
}

// A feature idea, an issue or a rating. An issue, or a "bad" verdict, opens a ticket.
// The "Suggest a feature" popup was closed or used: it is not shown to this account again.
export async function suggestSeen() {
  const user = (await viewedUser()) ? null : await currentUser();
  if (!user) return;
  await run("INSERT INTO user_store (user_id, key, value, updated_at) VALUES (?, 'suggest-seen', '1', ?) ON CONFLICT DO NOTHING", user.id, Date.now());
}

export async function sendFeedback(_: Message, form: FormData): Promise<Message> {
  const user = await requireUser("/app/home");
  const kind = ["feature", "issue", "general"].includes(text(form, "kind")) ? text(form, "kind") : "general";
  const rating = Math.round(Number(form.get("rating")));
  const mood = ["good", "bad"].includes(text(form, "mood")) ? text(form, "mood") : null;
  const message = text(form, "message");
  if (message.length < 5 || message.length > 2000) return fail("Write between 5 and 2,000 characters.");
  const recent = (await get<{ n: number }>("SELECT COUNT(*) n FROM feedback WHERE user_id = ? AND created_at > ?", user.id, Date.now() - 3600_000))!;
  if (recent.n >= 10) return fail("That's a lot at once. Please try again in an hour.");
  const ticket = kind === "issue" || mood === "bad" ? 1 : 0;
  const { rows } = await run(
    "INSERT INTO feedback (user_id, kind, rating, mood, message, page, ticket, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING id",
    user.id, kind, rating >= 1 && rating <= 5 ? rating : null, mood, message, text(form, "page").slice(0, 200), ticket, Date.now(),
  );
  revalidatePath("/admin");
  if (ticket) revalidatePath("/app/support");
  return {
    ok: true,
    text: ticket
      ? `Ticket #OB-${rows[0].id} opened. Our reply will show up in Support, with a dot on the bell.`
      : kind === "feature" ? "Thanks! Your idea is on our list." : "Thanks for the feedback!",
  };
}

export async function decideFeedback(form: FormData) {
  await requireAdmin();
  await run("UPDATE feedback SET status = ? WHERE id = ?", form.get("status") === "closed" ? "closed" : "open", Number(form.get("id")));
  revalidatePath("/admin", "layout");
  revalidatePath("/app/support", "layout");
}

export async function decideReview(form: FormData) {
  await requireAdmin();
  const publish = form.get("decision") === "publish";
  await run("UPDATE reviews SET approved = ? WHERE user_id = ?", publish ? 1 : 0, Number(form.get("id")));
  await track("admin", Number(form.get("id")), publish ? "Published the review" : "Hid the review");
  revalidatePath("/", "layout");
}

export async function saveSettings(_: Message, form: FormData): Promise<Message> {
  const admin = await requireAdmin();
  const upi = text(form, "upi");
  const [monthly, yearly, trial, plus, plusYearly] = ["monthly", "yearly", "trial", "plus", "plusYearly"].map((k) => Number(form.get(k)));
  if (upi && !/^[\w.-]+@[\w.-]+$/.test(upi)) return fail("Enter a valid UPI ID, such as name@bank.");
  if (![monthly, yearly, trial, plus, plusYearly].every((n) => Number.isInteger(n) && n > 0)) return fail("Prices must be whole rupees above 0.");
  const [bannerText, bannerLink] = [text(form, "bannerText").slice(0, 160), text(form, "bannerLink")];
  if (bannerLink && !/^\/[\w\-/#?=&]*$/.test(bannerLink)) return fail("The banner link must be a page on this site, starting with /.");
  const values = { upi, monthly, yearly, trial, plus, plusYearly, paidOnly: form.get("paidOnly") ? 1 : 0, bannerText, bannerLink };
  for (const [key, value] of Object.entries(values))
    await run("INSERT INTO settings VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value", key, String(value));
  await track("admin", null, `${admin.name} changed settings: prices ₹${trial}/${monthly}/${yearly}, Telegram ₹${plus}/${plusYearly}`);
  revalidatePath("/", "layout");
  return { ok: true, text: "Saved." };
}

// Telegram: the admin picks which of the bot's chats is free and which is paid, and can send a test.
export async function saveTelegram(_: Message, form: FormData): Promise<Message> {
  await requireAdmin();
  const { seenChats, send, telegramReady } = await import("@/lib/telegram");
  if (!telegramReady()) return fail("Add TELEGRAM_BOT_TOKEN to .env and restart the server first.");
  const known = (await seenChats()).map((c) => c.id);
  const [tgFree, tgPaid] = [text(form, "tgFree"), text(form, "tgPaid")];
  if ([tgFree, tgPaid].some((id) => id && !known.includes(id))) return fail("Choose chats the bot has been added to.");
  if (tgFree && tgFree === tgPaid) return fail("The free and the paid chat must be different.");
  for (const [key, value] of Object.entries({ tgFree, tgPaid }))
    await run("INSERT INTO settings VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value", key, value);
  if (form.get("test")) {
    try {
      for (const [chat, name] of [[tgFree, "free"], [tgPaid, "paid"]]) if (chat) await send(chat, `Test from ${process.env.SITE_URL ?? "the site"}: this is the ${name} chat.`);
    } catch (e) {
      return fail(e instanceof Error ? e.message : "Telegram refused the message.");
    }
  }
  revalidatePath("/admin");
  return { ok: true, text: form.get("test") ? "Saved, and a test message was sent." : "Saved." };
}

// Sends a paying member to a one-person invite link for the paid chat.
export async function joinTelegram() {
  const user = await requireUser("/app/account");
  const { inviteLink, telegramReady } = await import("@/lib/telegram");
  if (user.plus_until <= Date.now() && user.role !== "admin") redirect("/checkout?plan=plus");
  if (!telegramReady() || !(await getSettings()).tgPaid) redirect("/app/account");
  redirect(await inviteLink(user.id));
}

export type Answers = {
  experience: string;
  markets: string[];
  style: string;
  goals: string[];
  watch: string[];
  alerts: string[];
  plan: "trial" | "monthly" | "yearly";
};

// Progress through the welcome questions, saved as they are answered so a refresh (or another device)
// opens the same step with the same answers. Removed once the questions are finished.
export async function saveOnboardingDraft(draft: { step: number; answers: Answers }) {
  // Runs in the background while typing: after signing out it must not send the person anywhere, and an admin who only
  // looks at the account must not move the user's progress.
  const user = (await viewedUser()) ? null : await currentUser();
  if (!user) return;
  const value = JSON.stringify({ step: Math.max(0, Math.min(20, Math.floor(Number(draft?.step) || 0))), answers: draft?.answers ?? {} });
  if (value.length > 20_000) return;
  await run(
    `INSERT INTO user_store (user_id, key, value, updated_at) VALUES (?, 'onboarding-draft', ?, ?)
     ON CONFLICT (user_id, key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    user.id, value, Date.now(),
  );
}

// The welcome questions. Saves the answers and the chosen stocks. Someone with a plan goes on to the app. Without
// one, this returns "pay" and the page opens Razorpay in place, then calls this again once the plan is active.
export async function finishOnboarding(answers: Answers): Promise<"pay"> {
  const user = await requireUser("/app/welcome");
  const clean = cleanAnswers(answers);
  if (isPaid(user)) {
    await saveOnboarding(user.id, clean);
    redirect("/app/home");
  }
  // Not finished until it is paid: the answers wait as the draft, on the plan step, so a refresh opens the same step.
  await run(
    `INSERT INTO user_store (user_id, key, value, updated_at) VALUES (?, 'onboarding-draft', ?, ?)
     ON CONFLICT (user_id, key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    user.id, JSON.stringify({ step: PLAN_STEP, answers: clean }), Date.now(),
  );
  if (razorpayReady()) return "pay";
  redirect(`/checkout?plan=${clean.plan}`);
}

// Admin: empties the issues list (it also clears itself after 7 days).
export async function clearIssueList() {
  await requireAdmin();
  const { clearIssues } = await import("@/lib/issues");
  await clearIssues();
  revalidatePath("/admin", "layout");
}

// Removes one error from the log, e.g. once it is fixed.
export async function clearOneIssue(form: FormData) {
  await requireAdmin();
  const { clearIssue } = await import("@/lib/issues");
  await clearIssue(String(form.get("id") ?? ""));
  revalidatePath("/admin", "layout");
}

// Runs the database cleanup now instead of waiting for the 6-hour timer.
export async function runHousekeeping() {
  const admin = await requireAdmin();
  const { housekeep } = await import("@/lib/housekeeping");
  const r = await housekeep(true);
  if (r) await track("admin", null, `Database cleanup: ${r.deleted} old rows removed, ${r.size} MB used (by ${admin.name})`);
  revalidatePath("/admin/health");
}

// The admin panel's own sign-in. A few wrong tries from one address lock it for 15 minutes.
const adminTries = new Map<string, number[]>();

export async function adminLogin(_: Message, form: FormData): Promise<Message> {
  const { adminConfigured, credentialsOk, startAdminSession } = await import("@/lib/admin-auth");
  if (!adminConfigured()) return fail("Admin sign-in is not set up. Add ADMIN_EMAIL (or ADMIN_USERNAME) and ADMIN_PASSWORD (8+ characters) to .env, then restart.");
  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "local";
  const tries = (adminTries.get(ip) ?? []).filter((t) => Date.now() - t < 15 * 60_000);
  if (tries.length >= 5) return fail("Too many wrong tries. Wait 15 minutes.");
  if (!credentialsOk(text(form, "username"), String(form.get("password") ?? ""))) {
    adminTries.set(ip, [...tries, Date.now()]);
    await track("admin", null, `Wrong admin password from ${ip}`);
    return fail("Wrong username or password.");
  }
  adminTries.delete(ip);
  await startAdminSession();
  await track("admin", null, `Admin signed in from ${ip}`);
  redirect("/admin");
}

// Opens the app as a user, to see what they see. Written to the activity log and the user's timeline.
export async function viewAsUser(form: FormData) {
  const admin = await requireAdmin();
  const id = Number(form.get("id"));
  if (!Number.isSafeInteger(id) || !(await get("SELECT 1 FROM users WHERE id = ? AND blocked = 0", id))) redirect("/admin/users");
  const { startViewing } = await import("@/lib/admin-auth");
  await startViewing(id);
  await track("admin", id, `Opened the account as the user (by ${admin.name})`);
  redirect("/app/home");
}

export async function stopViewing() {
  const { endViewing, viewingId } = await import("@/lib/admin-auth");
  const id = await viewingId();
  await endViewing();
  redirect(id ? `/admin/users/${id}` : "/admin/users");
}

export async function adminLogout() {
  const { endAdminSession } = await import("@/lib/admin-auth");
  await endAdminSession();
  redirect("/admin/login");
}

// ---- Support chats ----

// A reply in a ticket chat, from the user who opened it or from the team (admin panel).
export async function sendTicketReply(_: Message, form: FormData): Promise<Message> {
  const { addReply, MAX_MESSAGE, recentUserReplies, ticketThread } = await import("@/lib/support");
  const id = Number(form.get("ticket"));
  const message = text(form, "message");
  const side = text(form, "side") === "admin" ? "admin" : "user";
  if (!Number.isSafeInteger(id) || id < 1) return fail("Unknown ticket.");
  if (!message) return fail("Write a message first.");
  if (message.length > MAX_MESSAGE) return fail(`Keep it under ${MAX_MESSAGE.toLocaleString("en-IN")} characters.`);
  if (side === "admin") {
    const admin = await requireAdmin();
    if (!(await ticketThread(id))) return fail("Unknown ticket.");
    await addReply(id, "admin", message);
    await track("admin", null, `Replied to ticket #OB-${id} (by ${admin.name})`);
    revalidatePath("/admin", "layout");
  } else {
    const user = await requireUser("/app/support");
    // Only the person who opened the ticket can write in it.
    if (!(await ticketThread(id, user.id))) return fail("Unknown ticket.");
    if ((await recentUserReplies(user.id)) >= 30) return fail("That's a lot of messages at once. Please wait a bit.");
    await addReply(id, "user", message);
    revalidatePath("/app/support", "layout");
    revalidatePath("/admin/feedback");
  }
  return { ok: true, text: "" };
}

// The team corrects a reply it already sent. The user sees the new text, marked "edited".
export async function editTicketReply(ticket: number, messageId: number, value: string): Promise<Message> {
  const admin = await requireAdmin();
  const { editTeamReply, MAX_MESSAGE } = await import("@/lib/support");
  const message = String(value).trim();
  if (!Number.isSafeInteger(ticket) || !Number.isSafeInteger(messageId)) return fail("Unknown message.");
  if (!message) return fail("Write a message first.");
  if (message.length > MAX_MESSAGE) return fail(`Keep it under ${MAX_MESSAGE.toLocaleString("en-IN")} characters.`);
  if (!(await editTeamReply(ticket, messageId, message))) return fail("This message can no longer be edited.");
  await track("admin", null, `Edited a reply in ticket #OB-${ticket} (by ${admin.name})`);
  revalidatePath("/admin/feedback", "layout");
  revalidatePath("/app/support", "layout");
  return { ok: true, text: "" };
}

// Marks a ticket's new replies as seen, when its chat is opened.
export async function readTicket(id: number, side: "user" | "admin") {
  const { markRead, ticketThread } = await import("@/lib/support");
  if (!Number.isSafeInteger(id) || id < 1) return;
  if (side === "admin") await requireAdmin();
  else {
    // The reply must stay "new" for the user when only an admin looked at it.
    if (await viewedUser()) return;
    const user = await requireUser("/app/support");
    if (!(await ticketThread(id, user.id))) return;
  }
  await markRead(id, side);
}
