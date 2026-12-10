import { currentUser, hasFullAccess } from "@/lib/auth";
import { all } from "@/lib/db";
import { scan } from "@/lib/feed";

export async function GET() {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in first" }, { status: 401 });
  const watch = (await all<{ symbol: string }>("SELECT symbol FROM watchlist WHERE user_id = ? ORDER BY pos", user.id)).map((r) => r.symbol);
  return Response.json({ ...scan(await hasFullAccess(user)), watch });
}
