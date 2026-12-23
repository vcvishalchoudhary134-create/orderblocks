import Link from "next/link";
import { forgotPassword } from "@/app/actions";
import ActionForm from "@/components/ActionForm";
import AuthShell from "@/components/AuthShell";

export const metadata = { title: "Reset your password | OrderBlocks", robots: { index: false, follow: true } };

export default function Page() {
  return (
    <AuthShell
      kicker="Account help" title="Back to your" accent="desk." heading="Forgot your password?" sub="Enter your email and we'll send you a link to choose a new one."
      lead="Your watchlist, journal and plan stay exactly as they were."
    >
      <ActionForm action={forgotPassword} button="Send reset link">
        <label className="block">Email<input name="email" type="email" required autoComplete="email" className="field" /></label>
      </ActionForm>
      <p className="mt-6 text-center text-sm text-muted">Remembered it? <Link href="/login" className="font-semibold text-accent hover:underline">Sign in</Link></p>
    </AuthShell>
  );
}
