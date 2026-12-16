import { currentUser, viewedUser } from "@/lib/auth";
import { all, get, run } from "@/lib/db";
import { databaseFull } from "@/lib/housekeeping";

// Journal, checklist and toolkit data saved in the browser, copied to the account (see CloudSync).
const allowed = (key: string, userId: number) => key === "trk2027" || key === `journal-${userId}`;
const MAX = 2_000_000;

export async function GET() {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });
  const rows = await all<{ key: string; value: string; updated_at: number }>(
    "SELECT key, value, updated_at FROM user_store WHERE user_id = ?", user.id,
  );
  return Response.json(Object.fromEntries(rows.map((r) => [r.key, { value: r.value, at: r.updated_at }])));
}

export async function PUT(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });
  // An admin looking at an account must not change the user's journal.
  if (await viewedUser()) return Response.json({ error: "Not saved: an admin has this account open." }, { status: 403 });
  const body = await request.json().catch(() => null);
  // A tab left open on another account must not write into this one.
  if (body?.user !== undefined && body.user !== user.id) return Response.json({ error: "This page belongs to another account. Reload it." }, { status: 409 });
  const key = String(body?.key ?? "");
  const value = body?.value;
  if (!allowed(key, user.id) || typeof value !== "string") return Response.json({ error: "Unknown data." }, { status: 400 });
  if (value.length > MAX) return Response.json({ error: "Too much data to save online." }, { status: 413 });
  try {
    JSON.parse(value);
  } catch {
    return Response.json({ error: "Not valid data." }, { status: 400 });
  }
  // Near the free database limit: allow saves that do not grow the data, refuse the rest.
  if (await databaseFull()) {
    const old = await get<{ size: number }>("SELECT length(value)::int size FROM user_store WHERE user_id = ? AND key = ?", user.id, key);
    if (value.length > (old?.size ?? 0)) return Response.json({ error: "Online storage is full right now. Your data is still saved in this browser." }, { status: 507 });
  }
  const at = Date.now();
  await run(
    `INSERT INTO user_store (user_id, key, value, updated_at) VALUES (?, ?, ?, ?)
     ON CONFLICT (user_id, key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    user.id, key, value, at,
  );
  return Response.json({ at });
}
