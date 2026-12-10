import { redirect } from "next/navigation";
import { cache } from "react";
import { get } from "./db";
import { markSeen } from "./events";
import { housekeepSoon } from "./housekeeping";
import { authClient } from "./supabase";

export type User = {
  id: number;
  email: string;
  name: string;
  role: "user" | "admin";
  blocked: number;
  paid_until: number;
  plus_until: number;
  created_at: number;
  // The answers from the welcome questions, as JSON. Null until they are finished.
  onboarding: string | null;
};

// The signed-in person (Supabase Auth), with their OrderBlocks row. Blocked accounts count as signed out.
export const currentUser = cache(async (): Promise<User | null> => {
  const supabase = await authClient();
  const { data } = await supabase.auth.getClaims();
  const authId = data?.claims?.sub;
  if (!authId) return null;
  const user = await get<User>(
    `SELECT id, email, name, role, blocked, paid_until, plus_until, created_at, onboarding
     FROM users WHERE auth_id = ? AND blocked = 0`,
    authId,
  );
  if (user) {
    await markSeen(user.id);
    housekeepSoon();
  }
  return user ?? null;
});

export async function requireUser(next = "/app") {
  return (await currentUser()) ?? redirect(`/login?next=${next}`);
}

// The admin panel: its own sign-in (ADMIN_USERNAME and ADMIN_PASSWORD in .env), not a user account.
export async function requireAdmin() {
  const { adminSession } = await import("./admin-auth");
  return (await adminSession()) ?? redirect("/admin/login");
}

// The app is paid only: a plan (Starter, Pro or Pro + Telegram) that has not ended, or an admin.
export const isPaid = (user: User) => user.role === "admin" || user.paid_until > Date.now() || user.plus_until > Date.now();
export const hasFullAccess = async (user: User) => isPaid(user);

// App pages: signed in, the welcome questions answered (they end on the plan), and a plan paid for.
// Without one the person is sent to the billing page; welcome, checkout and account stay open.
export async function requirePaid(next = "/app") {
  const user = await requireUser(next);
  if (user.onboarding === null) redirect("/app/welcome");
  if (!isPaid(user)) redirect("/checkout");
  return user;
}
