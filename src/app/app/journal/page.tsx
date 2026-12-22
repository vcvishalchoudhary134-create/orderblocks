import AppBar from "@/components/AppBar";
import JournalHub from "@/components/JournalHub";
import StarterLock from "@/components/StarterLock";
import { hasFullAccess, requirePaid } from "@/lib/auth";

export const metadata = { title: "Journal | OrderBlocks" };

export default async function Page({ searchParams }: PageProps<"/app/journal">) {
  const { tab } = await searchParams;
  const user = await requirePaid("/app/journal");
  return (
    <>
      <AppBar user={user} />
      {await hasFullAccess(user) ? (
        <JournalHub userId={user.id} start={typeof tab === "string" ? tab : undefined} />
      ) : (
        <StarterLock title="The trading journal is in Pro" text="Log every trade, see your win rate and what keeps costing you. Pro also opens every F&O stock.">
          <JournalHub userId={user.id} start={typeof tab === "string" ? tab : undefined} />
        </StarterLock>
      )}
    </>
  );
}
