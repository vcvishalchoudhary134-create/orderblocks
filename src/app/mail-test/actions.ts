"use server";

import type { Message } from "@/app/actions";
import { get } from "@/lib/db";
import { eventsReady, track } from "@/lib/events";
import { authClient } from "@/lib/supabase";
import { open } from "./open";
import { sendBySmtp } from "./smtp";

// TEMPORARY. The page is public, so the recipient is always CONTACT_EMAIL, and all visitors together get
// one email a minute and 20 a day.
export async function sendTest(_: Message, form: FormData): Promise<Message> {
  if (!open()) return { ok: false, text: "This test page has closed." };
  const to = (process.env.CONTACT_EMAIL ?? "").trim();
  if (!/^[^\s@<>]+@[^\s@<>]+$/.test(to)) return { ok: false, text: "CONTACT_EMAIL is missing or not an email address." };
  const how = form.get("how") === "supabase" ? "supabase" : "smtp";
  await eventsReady();
  const used = await get<{ minute: number; day: number }>(
    "SELECT COUNT(*) FILTER (WHERE created_at > ?)::int AS minute, COUNT(*)::int AS day FROM events WHERE kind = 'admin' AND detail LIKE 'Mail test%' AND created_at > ?",
    Date.now() - 60_000, Date.now() - 86_400_000,
  );
  if (used?.minute) return { ok: false, text: "One test a minute. Wait a little and try again." };
  if ((used?.day ?? 0) >= 20) return { ok: false, text: "20 tests were sent today. Try again tomorrow." };
  await track("admin", null, `Mail test page: sent with ${how}`);
  if (how === "smtp")
    return sendBySmtp(to, "OrderBlocks mail test (SMTP)", `This email was sent from the live site with the SMTP settings on Vercel.\n\nTime: ${new Date().toISOString()}\n`);
  const site = process.env.SITE_URL || "http://localhost:3210";
  const { error } = await (await authClient()).auth.resetPasswordForEmail(to, { redirectTo: `${site}/auth/callback?next=/reset-password` });
  return error
    ? { ok: false, text: `Supabase refused: ${error.code ?? error.status ?? ""} ${error.message}`.slice(0, 250) }
    : { ok: true, text: "Supabase accepted it. Look for a password reset email, in spam too." };
}
