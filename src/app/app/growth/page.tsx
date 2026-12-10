import Toolkit from "@/components/Toolkit";
import { GROWTH } from "@/lib/kit";
import { requirePaid } from "@/lib/auth";

export const metadata = { title: "Growth | OrderBlocks" };

// Growth pages from the Trader Reset Kit, with its downloads, as tabs beside Guides.
export default async function Page({ searchParams }: PageProps<"/app/growth">) {
  const user = await requirePaid("/app/growth");
  const { p } = await searchParams;
  return <Toolkit user={user} title="Guides" lead={["Guides", "/app/guides"]} sections={GROWTH} downloads start={typeof p === "string" ? p : undefined} />;
}
