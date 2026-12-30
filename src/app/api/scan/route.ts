import { after } from "next/server";
import { currentUser, hasFullAccess, isPaid } from "@/lib/auth";
import { all } from "@/lib/db";
import { BOARD_SIZE } from "@/lib/format";
import { getSettings } from "@/lib/settings";
import { ensureFresh, ready, scan } from "@/lib/feed";
import { STARTER, todaysPicks } from "@/lib/starter";

// Loading prices after the answer takes about a minute at most; the host's own limit is 5.
export const maxDuration = 120;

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
  const everyStock = scan(true).rows.filter((r) => !r.index);
  const picks = await todaysPicks(user.id);
  const extra = picks.length ? everyStock.filter((r) => picks.includes(r.symbol) && !base.rows.some((b) => b.symbol === r.symbol)) : [];
  const places = (side: "bull" | "bear") => Math.min(BOARD_SIZE, everyStock.filter((r) => r.side === side).length);
  const open = new Set([...base.rows, ...extra].map((r) => r.symbol));
  const lockedNames = (side: "bull" | "bear") =>
    everyStock.filter((r) => r.side === side).sort((a, b) => b.score - a.score).slice(0, BOARD_SIZE).filter((r) => !open.has(r.symbol)).map((r) => r.symbol);
  const teaser = {
    bull: places("bull"), bear: places("bear"),
    names: { bull: lockedNames("bull"), bear: lockedNames("bear") },
    proPerDay: Math.round((await getSettings()).monthly / 30),
  };
  return Response.json({ ...base, rows: [...base.rows, ...extra], watch, teaser, starter: { picks, picksLeft: Math.max(0, STARTER.picksPerDay - picks.length), perDay: STARTER.picksPerDay } });
}
