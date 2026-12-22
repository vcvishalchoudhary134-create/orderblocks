import { redirect } from "next/navigation";
import { cache } from "react";
import { viewingId } from "./admin-auth";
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
  // Pro features (every stock, journal, tools). Starter moves only paid_until. See src/lib/starter.ts.
  full_until: number;
  created_at: number;
  // The answers from the welcome questions, as JSON. Null until they are finished.
  onboarding: string | null;
};

const COLUMNS = "id, email, name, role, blocked, paid_until, plus_until, full_until, created_at, onboarding";

// The user whose account an admin has open ("Log in as" in the admin panel), or null.
export const viewedUser = cache(async (): Promise<User | null> => {
  const id = await viewingId();
  return id ? ((await get<User>(`SELECT ${COLUMNS} FROM users WHERE id = ? AND blocked = 0`, id)) ?? null) : null;
});

// The signed-in person (Supabase Auth), with their OrderBlocks row. Blocked accounts count as signed out.
export const currentUser = cache(async (): Promise<User | null> => {
  // An admin looking at an account is not the user being online, so it does not count as seen.
  const viewed = await viewedUser();
  if (viewed) return viewed;
  const supabase = await authClient();
  const { data } = await supabase.auth.getClaims();
  const authId = data?.claims?.sub;
  if (!authId) return null;
  const user = await get<User>(
    `SELECT ${COLUMNS} FROM users WHERE auth_id = ? AND blocked = 0`,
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
// Every stock and every tool: Pro, Pro + Telegram or an admin. Starter is paid but not full.
export const hasFullAccess = async (user: User) =>
  user.role === "admin" || user.full_until > Date.now() || user.plus_until > Date.now();

// App pages: signed in, the welcome questions answered (they end on the plan), and a plan paid for.
// Without one the person is sent to the billing page; welcome, checkout and account stay open.
export async function requirePaid(next = "/app") {
  const user = await requireUser(next);
  if (user.onboarding === null) redirect("/app/welcome");
  if (!isPaid(user)) redirect("/checkout");
  return user;
}
