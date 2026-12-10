import { get } from "@/lib/db";

export const dynamic = "force-dynamic";

// Quick check after a deploy: which settings are present and whether the database answers.
// Shows only yes/no and an error code, never a value.
export async function GET() {
  const env = Object.fromEntries(
    ["SUPABASE_DB_URL", "NEXT_PUBLIC_SUPABASE_URL", "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "SUPABASE_SECRET_KEY", "SITE_URL", "RZP_KEY_ID_TEST"].map((k) => [k, !!process.env[k]]),
  );
  const url = process.env.SUPABASE_DB_URL ?? "";
  const dbHost = url.includes("pooler.supabase.com") ? "pooler" : url.includes(".supabase.co") ? "direct (IPv6 only, fails on Vercel)" : url ? "other" : "missing";
  let db = "ok";
  try {
    await get("SELECT 1 AS ok");
  } catch (e) {
    const err = e as { code?: string; message?: string };
    db = `error ${err.code ?? ""} ${(err.message ?? "").replace(/postgres(ql)?:\/\/\S+/g, "<url>").slice(0, 120)}`.trim();
  }
  return Response.json({ env, dbHost, db });
}
