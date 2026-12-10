import Link from "next/link";
import { redirect } from "next/navigation";
import { login } from "@/app/actions";
import ActionForm from "@/components/ActionForm";
import AuthShell from "@/components/AuthShell";
import { currentUser } from "@/lib/auth";

export const metadata = { title: "Sign in | OrderBlocks" };

export default async function Page({ searchParams }: PageProps<"/login">) {
  if (await currentUser()) redirect("/app/home");
  const params = await searchParams;
  const next = String(params.next ?? "/app/home");
  return (
    <AuthShell
      kicker="Welcome back" title="Your desk is" accent="ready." heading="Sign in" sub="Pick up where you left off: your watchlist, journal and zones."
      lead="Sign in to see today's strongest setups, the zones they are trading at, and your own trading record."
    >
      {params.link === "expired" && (
        <p role="alert" className="mb-4 rounded-lg border border-bear/30 bg-bear/10 px-3 py-2 text-sm text-bear">
          That link has expired or was already used. Sign in, or <Link href="/forgot-password" className="underline">ask for a new reset link</Link>.
        </p>
      )}
      <ActionForm action={login} button="Sign in">
        <input type="hidden" name="next" value={next} />
        <label className="block">Email<input name="email" type="email" required autoComplete="email" className="field" /></label>
        <label className="mt-4 block">
          <span className="flex items-baseline justify-between">Password<Link href="/forgot-password" className="text-xs font-medium text-accent hover:underline">Forgot password?</Link></span>
          <input name="password" type="password" required autoComplete="current-password" className="field" />
        </label>
      </ActionForm>
      <p className="mt-6 text-center text-sm text-muted">New here? <Link href={`/register?next=${encodeURIComponent(next)}`} className="font-semibold text-accent hover:underline">Create a free account</Link></p>
    </AuthShell>
  );
}
