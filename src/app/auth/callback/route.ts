import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { authClient } from "@/lib/supabase";

// Links in the sign-up and password emails land here. They sign the person in, then go on to `next`.
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const asked = params.get("next") ?? "/app/home";
  const next = /^\/[a-z/-]*$/.test(asked) ? asked : "/app/home";
  const supabase = await authClient();
  const code = params.get("code");
  const tokenHash = params.get("token_hash");
  const { error } = code
    ? await supabase.auth.exchangeCodeForSession(code)
    : tokenHash
      ? await supabase.auth.verifyOtp({ token_hash: tokenHash, type: (params.get("type") ?? "email") as EmailOtpType })
      : { error: new Error("missing code") };
  if (error) return NextResponse.redirect(new URL("/login?link=expired", request.url));
  return NextResponse.redirect(new URL(next, request.url));
}
