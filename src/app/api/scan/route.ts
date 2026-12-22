import { after } from "next/server";
import { currentUser, hasFullAccess, isPaid } from "@/lib/auth";
import { all } from "@/lib/db";
import { ensureFresh, ready, scan } from "@/lib/feed";
import { STARTER, todaysPicks } from "@/lib/starter";

export async function GET() {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in first" }, { status: 401 });
  if (!isPaid(user)) return Response.json({ error: "Choose a plan first" }, { status: 402 });
  // Saved candles first, so there is data at once; refreshing carries on after the response is sent.
  await ready();
  after(() => ensureFresh());
  const watch = (await all<{ symbol: string }>("SELECT symbol FROM watchlist WHERE user_id = ? ORDER BY pos", user.id)).map((r) => r.symbol);
  if (await hasFullAccess(user)) return Response.json({ ...scan(true), watch });
  // Starter: the locked board, with today's own picks added so they show in the watchlist and on the map.
  const base = scan(false);
  const picks = await todaysPicks(user.id);
  const extra = picks.length ? scan(true).rows.filter((r) => picks.includes(r.symbol) && !base.rows.some((b) => b.symbol === r.symbol)) : [];
  return Response.json({ ...base, rows: [...base.rows, ...extra], watch, starter: { picks, picksLeft: Math.max(0, STARTER.picksPerDay - picks.length), perDay: STARTER.picksPerDay } });
}
