import { after, type NextRequest } from "next/server";
import { currentUser, hasFullAccess, isPaid } from "@/lib/auth";
import { detail, ensureFresh, lookup, ready, scan } from "@/lib/feed";
import { starterMayOpen } from "@/lib/starter";

// The forming 5-minute candle of one stock, read from memory: an open chart asks for it every 10 seconds.
// Loading prices after the answer takes about a minute at most; the host's own limit is 5.
export const maxDuration = 120;

export async function GET(request: NextRequest) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in first" }, { status: 401 });
  if (!isPaid(user)) return Response.json({ error: "Choose a plan first" }, { status: 402 });
  // Saved candles first, so there is data at once; refreshing carries on after the response is sent.
  await ready();
  after(() => ensureFresh());
  const symbol = request.nextUrl.searchParams.get("symbol") ?? "";
  if (!await hasFullAccess(user) && !scan(false).rows.some((r) => r.symbol === symbol) && !await starterMayOpen(user.id, symbol, false))
    return Response.json({ error: "Premium only" }, { status: 403 });
  // A stock outside the scan (opened from search) is loaded on demand.
  await lookup(symbol);
  const last = detail(symbol, 5)?.candles.at(-1);
  return last ? Response.json(last) : Response.json({ error: "Not loaded" }, { status: 404 });
}
