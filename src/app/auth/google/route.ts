import { NextResponse, type NextRequest } from "next/server";
import { authClient } from "@/lib/supabase";

// "Continue with Google": Supabase sends the person to Google, then back to /auth/callback, which signs them in.
// A new email gets an account (the link_auth_user trigger); an existing email signs in to that account.
// An ordinary address, not a server action: the browser just follows it, so it cannot fail with
// "An unexpected response was received from the server", and it works from a page loaded before a deploy.
export async function GET(request: NextRequest) {
  const asked = request.nextUrl.searchParams.get("next") ?? "";
  const next = /^\/[a-z/]*$/.test(asked) && !asked.startsWith("//") ? asked : "/app/home";
  const origin = process.env.SITE_URL || request.nextUrl.origin;
  let to = new URL("/login?google=failed", request.url).href;
  try {
    const { data, error } = await (await authClient()).auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${origin}/auth/callback?next=${encodeURIComponent(next)}`, queryParams: { prompt: "select_account" } },
    });
    if (!error && data.url) to = data.url;
  } catch (e) {
    console.error("Google sign-in could not start:", e instanceof Error ? e.message : e);
  }
  const response = NextResponse.redirect(to);
  // Each sign-in has its own one-time code, so the reply is never reused.
  response.headers.set("Cache-Control", "no-store");
  return response;
}
