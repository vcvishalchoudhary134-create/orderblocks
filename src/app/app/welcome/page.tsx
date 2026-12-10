import type { Answers } from "@/app/actions";
import Onboarding from "@/components/Onboarding";
import { requireUser } from "@/lib/auth";
import { get } from "@/lib/db";
import { allPlans, getSettings } from "@/lib/settings";
import { INSTRUMENTS } from "@/lib/universe";

export const metadata = { title: "Welcome | OrderBlocks" };

// New accounts land here first (see /app). It can be opened again later from the same address.
export default async function Page() {
  const user = await requireUser("/app/welcome");
  // The plans to choose from on the last step: Starter (once per account), then Pro monthly and yearly.
  const trialUsed = !!(await get("SELECT 1 FROM payments WHERE user_id = ? AND plan = 'trial' AND status IN ('pending', 'approved')", user.id));
  const saved = await get<{ value: string }>("SELECT value FROM user_store WHERE user_id = ? AND key = 'onboarding-draft'", user.id);
  const draft = saved ? (JSON.parse(saved.value) as { step: number; answers: Answers }) : null;
  const plans = allPlans(await getSettings()).filter((p) => ["monthly", "yearly"].includes(p.id) || (p.id === "trial" && !trialUsed));
  return (
    <Onboarding
      name={user.name}
      plans={plans}
      draft={draft}
      symbols={INSTRUMENTS.filter((i) => !i.index).map((i) => i.symbol)}
    />
  );
}
