import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

const url = () => process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const publishable = () => process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? "";

// Signs people in and out. The session lives in cookies; proxy.ts keeps it fresh.
export async function authClient() {
  const jar = await cookies();
  return createServerClient(url(), publishable(), {
    cookies: {
      getAll: () => jar.getAll(),
      setAll: (list) => {
        // Server components cannot set cookies; proxy.ts does it for them.
        try {
          for (const { name, value, options } of list) jar.set(name, value, options);
        } catch {}
      },
    },
  });
}

// Full access with the secret key. Server only: creating accounts, setting passwords, blocking.
export const adminClient = () =>
  createClient(url(), process.env.SUPABASE_SECRET_KEY ?? "", { auth: { persistSession: false, autoRefreshToken: false } });

// Whether "Continue with Google" is switched on in Supabase (Authentication > Sign In / Providers).
// Checked every 5 minutes, so the button appears by itself once it is.
export async function googleEnabled() {
  try {
    const res = await fetch(`${url()}/auth/v1/settings`, { headers: { apikey: publishable() }, next: { revalidate: 300 } });
    return res.ok && (await res.json()).external?.google === true;
  } catch {
    return false;
  }
}
