import { redirect } from "next/navigation";
import { adminLogin } from "@/app/actions";
import ActionForm from "@/components/ActionForm";
import { LogoMark } from "@/components/LogoMark";
import PasswordInput from "@/components/PasswordInput";
import { adminConfigured, adminSession } from "@/lib/admin-auth";

export const metadata = { title: "Admin sign in | OrderBlocks", robots: { index: false, follow: false } };

// The admin panel's own sign-in page. It does not use or create a user account.
export default async function Page() {
  if (await adminSession()) redirect("/admin");
  return (
    <main className="admin-ui grid min-h-dvh place-items-center p-4">
      <div className="panel w-full max-w-sm p-7">
        <div className="flex items-center gap-2.5">
          <LogoMark size={28} />
          <span className="font-display text-lg font-bold">Order<span className="text-accent">Blocks</span></span>
          <span className="ml-auto rounded bg-amber-400/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300">Admin</span>
        </div>
        <h1 className="mt-6 text-2xl font-semibold">Admin sign in</h1>
        <p className="mt-1 text-sm text-muted">For the OrderBlocks team only. User accounts cannot sign in here.</p>
        {!adminConfigured() && (
          <p role="alert" className="mt-4 rounded-lg border border-amber-300/30 bg-amber-300/10 p-3 text-sm text-amber-200">
            Not set up yet: add ADMIN_EMAIL (or ADMIN_USERNAME) and ADMIN_PASSWORD (at least 8 characters) to .env, then restart the server.
          </p>
        )}
        <ActionForm action={adminLogin} button="Sign in" className="mt-5 text-sm">
          <label className="block">Username or email<input name="username" autoComplete="username" required className="field" /></label>
          <label className="mt-3 block">Password<PasswordInput name="password" autoComplete="current-password" /></label>
        </ActionForm>
      </div>
    </main>
  );
}
