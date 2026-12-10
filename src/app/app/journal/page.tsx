import AppBar from "@/components/AppBar";
import JournalHub from "@/components/JournalHub";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "Journal | OrderBlocks" };

export default async function Page({ searchParams }: PageProps<"/app/journal">) {
  const { tab } = await searchParams;
  const user = await requireUser("/app/journal");
  return (
    <>
      <AppBar user={user} />
      <JournalHub userId={user.id} start={typeof tab === "string" ? tab : undefined} />
    </>
  );
}
