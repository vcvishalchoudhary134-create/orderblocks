import AppBar from "@/components/AppBar";
import Dashboard from "@/components/Dashboard";
import { requirePaid } from "@/lib/auth";

export default async function Page() {
  const user = await requirePaid();
  return (
    <>
      <AppBar user={user} />
      <Dashboard />
    </>
  );
}
