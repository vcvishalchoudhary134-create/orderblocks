import Toolkit from "@/components/Toolkit";
import { RISK } from "@/lib/kit";
import { requirePaid } from "@/lib/auth";

export const metadata = { title: "Tools | OrderBlocks" };

// Risk tools from the Trader Reset Kit, as tabs on the Tools page.
export default async function Page({ searchParams }: PageProps<"/app/toolkit">) {
  const { p } = await searchParams;
  const user = await requirePaid("/app/toolkit");
  return (
    <Toolkit user={user} title="Tools" sections={RISK} start={typeof p === "string" ? p : undefined} />
  );
}
