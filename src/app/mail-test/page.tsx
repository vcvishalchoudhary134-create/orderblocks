import type { Metadata } from "next";
import { connection } from "next/server";
import { notFound } from "next/navigation";
import ActionForm from "@/components/ActionForm";
import { get } from "@/lib/db";
import { sendTest } from "./actions";
import { open } from "./open";

// TEMPORARY, delete this folder after the mail test. Public: shows only whether each setting is there, never a value.
export const metadata: Metadata = { title: "Mail test", robots: { index: false, follow: false } };

const GROUPS: [string, string[]][] = [
  ["Site and database", ["SITE_URL", "NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "SUPABASE_SECRET_KEY", "SUPABASE_DB_URL"]],
  ["Email (SMTP)", ["SMTP_HOST", "SMTP_PORT", "SMTP_USER", "SMTP_PASS", "MAIL_FROM", "CONTACT_EMAIL"]],
  ["Payments", ["RZP_KEY_ID_TEST", "RZP_KEY_SECRET_TEST", "RZP_WEBHOOK_SECRET_TEST", "RZP_KEY_ID_LIVE", "RZP_KEY_SECRET_LIVE", "RZP_WEBHOOK_SECRET_LIVE"]],
  ["Market data and admin", ["UPSTOX_ACCESS_TOKEN", "ADMIN_EMAIL", "ADMIN_PASSWORD", "ADMIN_SESSION_SECRET"]],
  ["Business details", ["BUSINESS_NAME", "BUSINESS_CITY", "CONTACT_PHONE", "GRIEVANCE_OFFICER"]],
];

export default async function Page() {
  await connection();
  if (!open()) notFound();
  const db = await get("SELECT 1 AS ok").then(() => true, () => false);
  const missing = GROUPS.flatMap(([, keys]) => keys).filter((k) => !process.env[k]?.trim());
  return (
    <main className="mx-auto max-w-3xl px-5 py-12">
      <h1 className="text-3xl font-bold tracking-tight">Mail and settings test</h1>
      <p className="mt-2 text-sm text-muted">Temporary page. It shows only whether a setting is there, never its value.</p>

      <div className="mt-8 grid gap-4 md:grid-cols-2">
        <section className="rounded-2xl border border-line bg-panel p-5">
          <h2 className="font-semibold">1. Our SMTP</h2>
          <p className="mt-1 text-sm text-muted">Uses the SMTP settings on this server.</p>
          <ActionForm action={sendTest} button="Send SMTP test"><input type="hidden" name="how" value="smtp" /></ActionForm>
        </section>
        <section className="rounded-2xl border border-line bg-panel p-5">
          <h2 className="font-semibold">2. Supabase mail</h2>
          <p className="mt-1 text-sm text-muted">Sends the confirm and reset emails people get.</p>
          <ActionForm action={sendTest} button="Send Supabase test"><input type="hidden" name="how" value="supabase" /></ActionForm>
        </section>
      </div>
      <p className="mt-3 text-sm text-muted">Both go only to the owner&apos;s test address (vc…132@gmail.com). One a minute.</p>

      <h2 className="mt-10 text-xl font-semibold">Settings</h2>
      <p className={`mt-1 text-sm ${missing.length || !db ? "text-bear" : "text-bull"}`}>
        {missing.length ? `${missing.length} missing: ${missing.join(", ")}` : "Every setting is there."} Database: {db ? "connected" : "not reachable"}.
      </p>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {GROUPS.map(([title, keys]) => (
          <section key={title} className="rounded-2xl border border-line bg-panel p-5">
            <h3 className="text-sm font-semibold">{title}</h3>
            <ul className="mt-3 space-y-1.5 font-mono text-xs">
              {keys.map((k) => (
                <li key={k} className="flex justify-between gap-3">
                  <span className="truncate">{k}</span>
                  <b className={process.env[k]?.trim() ? "text-bull" : "text-bear"}>{process.env[k]?.trim() ? "set" : "missing"}</b>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </main>
  );
}
