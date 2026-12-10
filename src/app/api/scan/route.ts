import { after } from "next/server";
import { currentUser, hasFullAccess, isPaid } from "@/lib/auth";
import { all } from "@/lib/db";
import { ensureFresh, ready, scan } from "@/lib/feed";

export async function GET() {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in first" }, { status: 401 });
  if (!isPaid(user)) return Response.json({ error: "Choose a plan first" }, { status: 402 });
  // Saved candles first, so there is data at once; refreshing carries on after the response is sent.
  await ready();
  after(() => ensureFresh());
  const watch = (await all<{ symbol: string }>("SELECT symbol FROM watchlist WHERE user_id = ? ORDER BY pos", user.id)).map((r) => r.symbol);
  return Response.json({ ...scan(await hasFullAccess(user)), watch });
}
