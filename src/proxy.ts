import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

// Refreshes the Supabase sign-in cookies before a page renders, so server code always sees a valid session.
export async function proxy(request: NextRequest) {
  // The live site has one address for search engines: the vercel.app one leads to SITE_URL (production only;
  // preview deployments and /api, which webhooks call, are left alone).
  const site = process.env.SITE_URL ? new URL(process.env.SITE_URL) : null;
  if (process.env.VERCEL_ENV === "production" && site && request.nextUrl.hostname.endsWith(".vercel.app") && site.hostname !== request.nextUrl.hostname) {
    return NextResponse.redirect(new URL(request.nextUrl.pathname + request.nextUrl.search, site.origin), 308);
  }
  // Supabase sends a sign-in back to the Site URL (with ?code=) when the callback address is not in its
  // Redirect URLs list. Hand the code on to /auth/callback so Google sign-in still finishes.
  const code = request.nextUrl.searchParams.get("code");
  if (code && request.nextUrl.pathname !== "/auth/callback" && !request.nextUrl.pathname.startsWith("/checkout")) {
    const to = new URL("/auth/callback", request.url);
    to.searchParams.set("code", code);
    to.searchParams.set("next", "/app/home");
    return NextResponse.redirect(to);
  }
  let response = NextResponse.next({ request });
  if (!request.cookies.getAll().some((c) => c.name.startsWith("sb-"))) return response;
  const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll: (list, headers) => {
        for (const { name, value } of list) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of list) response.cookies.set(name, value, options);
        for (const [key, value] of Object.entries(headers ?? {})) response.headers.set(key, value);
      },
    },
  });
  await supabase.auth.getClaims();
  return response;
}

export const config = {
  // Pages and server actions only: not static files, images or the live data APIs polled every few seconds.
  matcher: ["/((?!_next/static|_next/image|api/|shots/|.*\\.(?:svg|png|jpg|jpeg|webp|ico|txt|xml)$).*)"],
};
