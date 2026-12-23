import Link from "next/link";
import { redirect } from "next/navigation";
import { login } from "@/app/actions";
import ActionForm from "@/components/ActionForm";
import AuthShell from "@/components/AuthShell";
import GoogleButton from "@/components/GoogleButton";
import { currentUser } from "@/lib/auth";
import { googleEnabled } from "@/lib/supabase";
import PasswordInput from "@/components/PasswordInput";

export const metadata = {
  title: "Sign in | OrderBlocks",
  description: "Sign in to OrderBlocks to open the NSE F&O order block scanner, charts, strength board and your trading journal.",
  alternates: { canonical: "/login" },
  // Kept out of search results; links on it are still followed.
  robots: { index: false, follow: true },
};

export default async function Page({ searchParams }: PageProps<"/login">) {
  if (await currentUser()) redirect("/app/home");
  const params = await searchParams;
  const next = String(params.next ?? "/app/home");
  return (
    <AuthShell
      kicker="Welcome back" title="Your desk is" accent="ready." heading="Sign in" sub="Your watchlist, journal and zones."
      lead="Sign in to see today's strongest setups, the zones they are trading at, and your own trading record."
    >
      {params.google === "failed" && (
        <p role="alert" className="mb-4 rounded-lg border border-bear/30 bg-bear/10 px-3 py-2 text-sm text-bear">
          Google sign-in did not finish. Try again, or sign in with your email.
        </p>
      )}
      {params.link === "expired" && (
        <p role="alert" className="mb-4 rounded-lg border border-bear/30 bg-bear/10 px-3 py-2 text-sm text-bear">
          That link has expired or was already used. Sign in, or <Link href="/forgot-password" className="underline">ask for a new reset link</Link>.
        </p>
      )}
      {(await googleEnabled()) && <GoogleButton next={next} />}
      <ActionForm action={login} button="Sign in">
        <input type="hidden" name="next" value={next} />
        <label className="block">Email<input name="email" type="email" required autoComplete="email" className="field" /></label>
        <label className="mt-3 block">
          <span className="flex items-baseline justify-between">Password<Link href="/forgot-password" className="text-xs font-medium text-accent hover:underline">Forgot password?</Link></span>
          <PasswordInput name="password" required autoComplete="current-password" />
        </label>
      </ActionForm>
      <p className="mt-4 text-center text-sm text-muted">New here? <Link href={`/register?next=${encodeURIComponent(next)}`} className="font-semibold text-accent hover:underline">Create an account</Link></p>
    </AuthShell>
  );
}
