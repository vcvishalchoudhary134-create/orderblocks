import type { Answers } from "@/app/actions";
import Onboarding from "@/components/Onboarding";
import { requireUser } from "@/lib/auth";
import { get } from "@/lib/db";
import { allPlans, getSettings } from "@/lib/settings";
import { INSTRUMENTS } from "@/lib/universe";

// Browser translation rewrites the text React is about to change, and the steps then crash ("insertBefore").
// This stops the offer to translate; translate="no" in Onboarding stops the translation itself.
export const metadata = { title: "Welcome | OrderBlocks", other: { google: "notranslate" } };

// New accounts land here first (see /app). It can be opened again later from the same address.
export default async function Page() {
  const user = await requireUser("/app/welcome");
  // The plans to choose from on the last step: Starter, then Pro monthly and yearly.
  const saved = await get<{ value: string }>("SELECT value FROM user_store WHERE user_id = ? AND key = 'onboarding-draft'", user.id);
  const draft = saved ? (JSON.parse(saved.value) as { step: number; answers: Answers }) : null;
  const plans = allPlans(await getSettings()).filter((p) => ["trial", "monthly", "yearly"].includes(p.id));
  return (
    <Onboarding
      name={user.name}
      plans={plans}
      draft={draft}
      symbols={INSTRUMENTS.filter((i) => !i.index).map((i) => i.symbol)}
    />
  );
}
