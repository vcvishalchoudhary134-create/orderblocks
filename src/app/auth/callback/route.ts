import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { get } from "@/lib/db";
import { track } from "@/lib/events";
import { authClient } from "@/lib/supabase";

// Links in the sign-up and password emails, and Google sign-in, land here. They sign the person in, then go on to `next`.
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const asked = params.get("next") ?? "/app/home";
  const next = /^\/[a-z/-]*$/.test(asked) ? asked : "/app/home";
  // Google sends an error back when the person cancels or the provider is not set up.
  if (params.get("error")) return NextResponse.redirect(new URL("/login?google=failed", request.url));
  const supabase = await authClient();
  const code = params.get("code");
  const tokenHash = params.get("token_hash");
  const { data, error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type: (params.get("type") ?? "email") as EmailOtpType })
      : { error: new Error("missing code") };
  if (error) return NextResponse.redirect(new URL("/login?link=expired", request.url));
  // Google sign-in, or an email link. An account made in the last 2 minutes counts as a sign-up.
  const authId = data?.user?.id;
  const row = authId ? await get<{ id: number; created_at: number }>("SELECT id, created_at FROM users WHERE auth_id = ?", authId) : undefined;
  if (row) {
    const how = code ? (data?.user?.app_metadata?.provider === "google" ? "google" : "link") : "email link";
    await track(Date.now() - row.created_at < 120_000 ? "signup" : "login", row.id, how);
  }
  return NextResponse.redirect(new URL(next, request.url));
}
