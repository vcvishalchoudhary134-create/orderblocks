import { currentUser } from "@/lib/auth";
import { all, get, run } from "@/lib/db";
import { INSTRUMENTS } from "@/lib/universe";

const LIMIT = 30;

// Adds the stock to the user's watchlist, or removes it if it is already there. Returns the new list.
export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in first" }, { status: 401 });
  const symbol = String((await request.json().catch(() => ({}))).symbol ?? "");
  if (!INSTRUMENTS.some((i) => i.symbol === symbol)) return Response.json({ error: "Unknown stock" }, { status: 400 });
  const removed = (await run("DELETE FROM watchlist WHERE user_id = ? AND symbol = ?", user.id, symbol)).changes;
  if (!removed) {
    const { n } = (await get<{ n: number }>("SELECT COUNT(*) n FROM watchlist WHERE user_id = ?", user.id))!;
    if (n >= LIMIT) return Response.json({ error: `A watchlist holds up to ${LIMIT} stocks.` }, { status: 400 });
    await run("INSERT INTO watchlist (user_id, symbol) VALUES (?, ?) ON CONFLICT DO NOTHING", user.id, symbol);
  }
  return Response.json((await all<{ symbol: string }>("SELECT symbol FROM watchlist WHERE user_id = ? ORDER BY pos", user.id)).map((r) => r.symbol));
}
