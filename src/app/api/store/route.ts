import { currentUser } from "@/lib/auth";
import { all, run } from "@/lib/db";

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
  const body = await request.json().catch(() => null);
  const key = String(body?.key ?? "");
  const value = body?.value;
  if (!allowed(key, user.id) || typeof value !== "string") return Response.json({ error: "Unknown data." }, { status: 400 });
  if (value.length > MAX) return Response.json({ error: "Too much data to save online." }, { status: 413 });
  try {
    JSON.parse(value);
  } catch {
    return Response.json({ error: "Not valid data." }, { status: 400 });
  }
  const at = Date.now();
  await run(
    `INSERT INTO user_store (user_id, key, value, updated_at) VALUES (?, ?, ?, ?)
     ON CONFLICT (user_id, key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`,
    user.id, key, value, at,
  );
  return Response.json({ at });
}
