import { after } from "next/server";
import { currentUser } from "@/lib/auth";
import { ensureFresh, ready, scan } from "@/lib/feed";

// A few market facts for the panel beside the welcome questions. People there have not paid yet, so this is
// only the day's moves: no zones, scores or ranking, which /api/scan gives to people with a plan.
export type MarketNow = { total: number; up: number; down: number; gainers: Move[]; losers: Move[] };
type Move = { symbol: string; change: number };

// Loading prices after the answer takes about a minute at most; the host's own limit is 5.
export const maxDuration = 120;

export async function GET() {
  if (!(await currentUser())) return Response.json({ error: "Sign in first" }, { status: 401 });
  await ready();
  after(() => ensureFresh());
  const stocks = scan(true).rows.filter((r) => !r.index).map((r) => ({ symbol: r.symbol, change: r.fromOpen })).sort((a, b) => b.change - a.change);
  return Response.json({
    total: stocks.length,
    up: stocks.filter((r) => r.change > 0).length,
    down: stocks.filter((r) => r.change < 0).length,
    gainers: stocks.filter((r) => r.change > 0).slice(0, 3),
    losers: stocks.filter((r) => r.change < 0).slice(-3).reverse(),
  } satisfies MarketNow);
}
