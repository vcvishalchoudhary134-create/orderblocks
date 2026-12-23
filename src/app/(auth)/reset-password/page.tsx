import { redirect } from "next/navigation";
import { resetPassword } from "@/app/actions";
import ActionForm from "@/components/ActionForm";
import AuthShell from "@/components/AuthShell";
import { currentUser } from "@/lib/auth";
import PasswordInput from "@/components/PasswordInput";

export const metadata = { title: "Choose a new password | OrderBlocks", robots: { index: false, follow: true } };

// Reached from the reset email, which has already signed the person in.
export default async function Page() {
  if (!(await currentUser())) redirect("/forgot-password");
  return (
    <AuthShell
      kicker="Account help" title="Back to your" accent="desk." heading="Choose a new password" sub="Use at least 8 characters."
      lead="Your watchlist, journal and plan stay exactly as they were."
    >
      <ActionForm action={resetPassword} button="Save new password">
        <label className="block">New password<PasswordInput name="password" required minLength={8} autoComplete="new-password" /></label>
        <label className="mt-4 block">Repeat it<PasswordInput name="confirm" required minLength={8} autoComplete="new-password" /></label>
      </ActionForm>
    </AuthShell>
  );
}
