import type { Answers } from "@/app/actions";
import { get, transaction } from "./db";
import { track } from "./events";
import { INSTRUMENTS } from "./universe";

// The plan step, the last of the welcome questions (counted from 0).
export const PLAN_STEP = 6;

const list = (v: unknown, max = 10) => (Array.isArray(v) ? v.map((x) => String(x).slice(0, 60)).slice(0, max) : []);

// Answers come from the browser: keep only what is expected.
export function cleanAnswers(raw: Partial<Answers> | null | undefined): Answers {
  const a = raw ?? {};
  return {
    experience: String(a.experience ?? "").slice(0, 40),
    markets: list(a.markets),
    style: String(a.style ?? "").slice(0, 40),
    goals: list(a.goals),
    watch: list(a.watch, 30).filter((s) => INSTRUMENTS.some((i) => i.symbol === s)),
    alerts: list(a.alerts),
    plan: a.plan && ["trial", "monthly", "yearly"].includes(a.plan) ? a.plan : "monthly",
  };
}

// Marks the welcome questions as finished. Only for people with a plan: until the payment the answers stay a draft.
export async function saveOnboarding(userId: number, answers: Answers) {
  const first = await transaction(async (db) => {
    const row = await db.get<{ onboarding: string | null }>("SELECT onboarding FROM users WHERE id = ? FOR UPDATE", userId);
    if (!row) return false;
    await db.run("UPDATE users SET onboarding = ? WHERE id = ?", JSON.stringify(answers), userId);
    for (const symbol of answers.watch) await db.run("INSERT INTO watchlist (user_id, symbol) VALUES (?, ?) ON CONFLICT DO NOTHING", userId, symbol);
    await db.run("DELETE FROM user_store WHERE user_id = ? AND key = 'onboarding-draft'", userId);
    return row.onboarding === null;
  });
  if (first) await track("onboarding_done", userId, `Chose ${answers.plan}; ${answers.experience || "no experience given"}`);
}

// Called once a plan has started, also when only the webhook or an admin reports it: someone who was waiting on the plan
// step is now finished. Someone who stopped earlier still gets the remaining questions. Never throws: the payment is
// already recorded, and the welcome page finishes it as well.
export async function completeOnboarding(userId: number) {
  try {
    const row = await get<{ value: string }>(
      `SELECT s.value FROM user_store s JOIN users u ON u.id = s.user_id
       WHERE s.user_id = ? AND s.key = 'onboarding-draft' AND u.onboarding IS NULL`, userId,
    );
    const draft = row && (JSON.parse(row.value) as { step: number; answers: Partial<Answers> });
    if (draft && draft.step >= PLAN_STEP) await saveOnboarding(userId, cleanAnswers(draft.answers));
  } catch (e) {
    console.error("Could not finish the welcome questions after a payment:", e instanceof Error ? e.message : e);
  }
}
