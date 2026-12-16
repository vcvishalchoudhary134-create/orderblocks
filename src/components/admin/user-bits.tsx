import { PLAN_STEP } from "@/lib/onboarding";
import { Chip, when } from "./ui";

// How a user's plan and onboarding are shown in the admin lists.
export const STEPS = ["Experience", "Markets", "Style", "Goals", "Stocks", "Alerts", "Plan"];

export function planOf(u: { paid_until: number; plus_until: number; role: string }) {
  const now = Date.now();
  if (u.role === "admin") return <Chip>admin</Chip>;
  if (u.plus_until > now) return <Chip tone="paid">Pro + Telegram · till {when(u.plus_until).split(",")[0]}</Chip>;
  if (u.paid_until > now) return <Chip tone="paid">Pro · till {when(u.paid_until).split(",")[0]}</Chip>;
  if (u.paid_until > 0) return <Chip tone="left">expired {when(u.paid_until).split(",")[0]}</Chip>;
  return <Chip>no plan</Chip>;
}

// Done means answered and paid (the same rule as ONBOARDED in admin-data). Answered without a payment is the plan step.
export function onboardingOf(u: { role: string; onboarding: string | null; draft_step: number | null; paid_until: number; plus_until: number; payments: number }) {
  if (u.role === "admin" || (u.onboarding && (u.paid_until > 0 || u.plus_until > 0 || u.payments > 0))) return <Chip tone="good">done</Chip>;
  const step = u.onboarding ? PLAN_STEP : u.draft_step;
  if (step === null) return <Chip>not started</Chip>;
  if (step >= PLAN_STEP) return <Chip tone="warn">payment left</Chip>;
  return <Chip tone="warn">step {step + 1} · {STEPS[step]}</Chip>;
}

