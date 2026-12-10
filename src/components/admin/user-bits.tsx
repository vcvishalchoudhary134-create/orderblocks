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

export const onboardingOf = (u: { onboarding: string | null; draft_step: number | null }) =>
  u.onboarding ? <Chip tone="good">done</Chip> : u.draft_step === null ? <Chip>not started</Chip> : <Chip tone="warn">step {u.draft_step + 1} · {STEPS[u.draft_step]}</Chip>;

