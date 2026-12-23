import Link from "next/link";
import { redirect } from "next/navigation";
import { register } from "@/app/actions";
import ActionForm from "@/components/ActionForm";
import AuthShell from "@/components/AuthShell";
import GoogleButton from "@/components/GoogleButton";
import { currentUser } from "@/lib/auth";
import { getSettings, rupees } from "@/lib/settings";
import { googleEnabled } from "@/lib/supabase";
import { STOCK_COUNT } from "@/content/site";
import PasswordInput from "@/components/PasswordInput";

export const metadata = {
  title: "Create account | OrderBlocks",
  description: "Create an OrderBlocks account to scan NSE F&O stocks for order block zones and liquidity sweeps, and keep a trading journal.",
  alternates: { canonical: "/register" },
  robots: { index: false, follow: true },
};

export default async function Page({ searchParams }: PageProps<"/register">) {
  if (await currentUser()) redirect("/app/home");
  const next = String((await searchParams).next ?? "/app/home");
  return (
    <AuthShell
      kicker="Get started" title={`From ${STOCK_COUNT} charts to`} accent="a few." heading="Create account" sub={`Plans from ${rupees((await getSettings()).trial)} for 30 days. Nothing renews by itself.`}
      lead="OrderBlocks scans the F&O list for order block zones and liquidity sweeps, so you only open the charts that matter."
    >
      {(await googleEnabled()) && <GoogleButton next={next} />}
      <ActionForm action={register} button="Create account">
        <input type="hidden" name="next" value={next} />
        <label className="block">Name<input name="name" required maxLength={80} autoComplete="name" className="field" /></label>
        <label className="mt-3 block">Email<input name="email" type="email" required autoComplete="email" className="field" /></label>
        <label className="mt-3 block">Password, at least 8 characters<PasswordInput name="password" required minLength={8} autoComplete="new-password" /></label>
      </ActionForm>
      <p className="mt-3 text-center text-xs text-muted">
        By creating an account you accept the <Link href="/terms" className="underline">terms</Link> and <Link href="/privacy" className="underline">privacy policy</Link>.
      </p>
      <p className="mt-2 text-center text-sm text-muted">Have an account? <Link href={`/login?next=${encodeURIComponent(next)}`} className="font-semibold text-accent hover:underline">Sign in</Link></p>
    </AuthShell>
  );
}
