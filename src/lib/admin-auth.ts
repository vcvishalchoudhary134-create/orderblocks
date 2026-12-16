import { createHash, createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";

// The admin panel has its own sign-in, separate from user accounts: one username and password from .env
// (ADMIN_USERNAME, or ADMIN_EMAIL if that is not set, and ADMIN_PASSWORD). A signed cookie keeps the admin in for SESSION_HOURS. Changing the
// password, or ADMIN_SESSION_SECRET, signs every admin out.

const COOKIE = "ob_admin";
const SESSION_HOURS = 12;

const username = () => (process.env.ADMIN_USERNAME || process.env.ADMIN_EMAIL || "").trim();
const password = () => process.env.ADMIN_PASSWORD ?? "";

export const adminConfigured = () => !!(username() && password().length >= 8);

const key = () => createHash("sha256").update(`ob-admin|${password()}|${process.env.ADMIN_SESSION_SECRET ?? ""}`).digest();
const sign = (value: string) => createHmac("sha256", key()).update(value).digest("base64url");
// Compares two strings in constant time, so the answer time does not leak how much matched.
const same = (a: string, b: string) => timingSafeEqual(createHash("sha256").update(a).digest(), createHash("sha256").update(b).digest());

export function credentialsOk(user: string, pass: string) {
  if (!adminConfigured()) return false;
  // Both checks always run.
  return [same(user.trim(), username()), same(pass, password())].every(Boolean);
}

export async function startAdminSession() {
  const expires = Date.now() + SESSION_HOURS * 3_600_000;
  const value = `${expires}.${sign(String(expires))}`;
  (await cookies()).set(COOKIE, value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: SESSION_HOURS * 3600,
  });
}

export async function endAdminSession() {
  const jar = await cookies();
  jar.delete(COOKIE);
  jar.delete(VIEW_COOKIE);
}

// "Log in as": the admin sees the app as one user. A second signed cookie names the user. It works only together
// with a valid admin session and ends after an hour. The user's own sign-in and password are never touched.
export const VIEW_COOKIE = "ob_view";
const VIEW_MS = 3_600_000;

export async function startViewing(userId: number) {
  const value = `${userId}.${Date.now() + VIEW_MS}`;
  (await cookies()).set(VIEW_COOKIE, `${value}.${sign(`view|${value}`)}`, {
    httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "strict", path: "/", maxAge: VIEW_MS / 1000,
  });
}

export async function endViewing() {
  (await cookies()).delete(VIEW_COOKIE);
}

// The id of the user whose account the admin has open, or null.
export async function viewingId(): Promise<number | null> {
  const [id, expires, signature] = ((await cookies()).get(VIEW_COOKIE)?.value ?? "").split(".");
  if (!id || !expires || !signature || !(Number(expires) > Date.now())) return null;
  if (!same(signature, sign(`view|${id}.${expires}`)) || !(await adminSession())) return null;
  return Number(id);
}

export type Admin = { name: string };

// The signed-in admin, or null.
export async function adminSession(): Promise<Admin | null> {
  if (!adminConfigured()) return null;
  const value = (await cookies()).get(COOKIE)?.value ?? "";
  const [expires, signature] = value.split(".");
  if (!expires || !signature || Number(expires) < Date.now()) return null;
  const good = sign(expires);
  if (good.length !== signature.length || !timingSafeEqual(Buffer.from(good), Buffer.from(signature))) return null;
  return { name: username() };
}
