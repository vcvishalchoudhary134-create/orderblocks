import AppBar from "@/components/AppBar";
import JournalHub from "@/components/JournalHub";
import { requirePaid } from "@/lib/auth";

export const metadata = { title: "Journal | OrderBlocks" };

export default async function Page({ searchParams }: PageProps<"/app/journal">) {
  const { tab } = await searchParams;
  const user = await requirePaid("/app/journal");
  return (
    <>
      <AppBar user={user} />
      <JournalHub userId={user.id} start={typeof tab === "string" ? tab : undefined} />
    </>
  );
}
