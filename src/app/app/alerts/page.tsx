import AppBar from "@/components/AppBar";
import { SuggestButton } from "@/components/Feedback";
import LockedAlerts from "@/components/LockedAlerts";
import MemberAlerts from "@/components/MemberAlerts";
import { requirePaid } from "@/lib/auth";
import { hasAlerts } from "@/lib/member-alerts";
import { INSTRUMENTS } from "@/lib/universe";

export const metadata = { title: "Alerts | OrderBlocks" };

export default async function Page() {
  const user = await requirePaid("/app/alerts");
  return (
    <>
      <AppBar user={user} />
      <div className="flex flex-col pb-20 md:pb-0 md:pl-[64px] lg:h-dvh lg:min-h-[600px]">
        <header className="flex min-h-12 shrink-0 items-center gap-4 border-b border-white/10 px-4 py-2.5 pr-16 sm:pr-72">
          <h1 className="font-display text-lg font-bold">Alerts</h1>
          <span className="text-sm text-muted max-lg:hidden">Your stocks reaching a zone or sweeping a level.</span>
          <span className="ml-auto"><SuggestButton /></span>
        </header>
        {hasAlerts(user) ? <MemberAlerts symbols={INSTRUMENTS.map((i) => i.symbol)} /> : <LockedAlerts />}
      </div>
    </>
  );
}
