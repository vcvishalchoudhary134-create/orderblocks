import { currentUser, hasFullAccess } from "@/lib/auth";
import { STARTER } from "@/lib/starter";
import { all, get, run } from "@/lib/db";
import { limiter } from "@/lib/allow";
import { INSTRUMENTS } from "@/lib/universe";

const LIMIT = 30;
const mayChange = limiter(60, 60_000);

// Adds the stock to the user's watchlist, or removes it if it is already there. Returns the new list.
export async function POST(request: Request) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in first" }, { status: 401 });
  if (!mayChange(user.id)) return Response.json({ error: "Too many changes at once. Wait a minute." }, { status: 429 });
  const symbol = String((await request.json().catch(() => ({}))).symbol ?? "");
  if (!INSTRUMENTS.some((i) => i.symbol === symbol)) return Response.json({ error: "Unknown stock" }, { status: 400 });
  const removed = (await run("DELETE FROM watchlist WHERE user_id = ? AND symbol = ?", user.id, symbol)).changes;
  if (!removed) {
    const { n } = (await get<{ n: number }>("SELECT COUNT(*) n FROM watchlist WHERE user_id = ?", user.id))!;
    const limit = (await hasFullAccess(user)) ? LIMIT : STARTER.watchlist;
    if (n >= limit)
      return Response.json({ error: limit === LIMIT ? `A watchlist holds up to ${LIMIT} stocks.` : `Starter watches up to ${limit} stocks. Pro watches up to ${LIMIT}.` }, { status: 400 });
    await run("INSERT INTO watchlist (user_id, symbol) VALUES (?, ?) ON CONFLICT DO NOTHING", user.id, symbol);
  }
  return Response.json((await all<{ symbol: string }>("SELECT symbol FROM watchlist WHERE user_id = ? ORDER BY pos", user.id)).map((r) => r.symbol));
}
