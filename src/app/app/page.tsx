import AppBar from "@/components/AppBar";
import Dashboard from "@/components/Dashboard";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";

export default async function Page() {
  const user = await requireUser();
  if (user.onboarding === null) redirect("/app/welcome");
  return (
    <>
      <AppBar user={user} />
      <Dashboard />
    </>
  );
}
