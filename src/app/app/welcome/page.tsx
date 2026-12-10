import Onboarding from "@/components/Onboarding";
import { requireUser } from "@/lib/auth";
import { getSettings, plansFrom } from "@/lib/settings";
import { INSTRUMENTS } from "@/lib/universe";

export const metadata = { title: "Welcome | OrderBlocks" };

// New accounts land here first (see /app). It can be opened again later from the same address.
export default async function Page() {
  const user = await requireUser("/app/welcome");
  return (
    <Onboarding
      name={user.name}
      plans={plansFrom(await getSettings())}
      symbols={INSTRUMENTS.filter((i) => !i.index).map((i) => i.symbol)}
    />
  );
}
