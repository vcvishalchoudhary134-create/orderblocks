import { after, type NextRequest } from "next/server";
import { currentUser, hasFullAccess, isPaid } from "@/lib/auth";
import { detail, ensureFresh, lookup, ready, scan } from "@/lib/feed";
import { starterLimitText, starterMayOpen } from "@/lib/starter";
import { INSTRUMENTS } from "@/lib/universe";

// Loading prices after the answer takes about a minute at most; the host's own limit is 5.
export const maxDuration = 120;

export async function GET(request: NextRequest) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in first" }, { status: 401 });
  if (!isPaid(user)) return Response.json({ error: "Choose a plan first" }, { status: 402 });
  // Saved candles first, so there is data at once; refreshing carries on after the response is sent.
  await ready();
  after(() => ensureFresh());
  const q = request.nextUrl.searchParams;
  const symbol = q.get("symbol") ?? "";
  // Starter: the day's top setups and indices, plus a few stocks of its own choice a day.
  if (!await hasFullAccess(user) && !scan(false).rows.some((r) => r.symbol === symbol)
    && !(INSTRUMENTS.some((i) => i.symbol === symbol) && await starterMayOpen(user.id, symbol, true)))
    return Response.json({ error: `Today's picks are used up. ${starterLimitText}`, upgrade: true }, { status: 403 });
  // A stock outside the scan (opened from search) is loaded on demand.
  await lookup(symbol);
  const data = detail(symbol, q.get("tf") === "15" ? 15 : q.get("tf") === "60" ? 60 : 5);
  return data ? Response.json(data) : Response.json({ error: "Not loaded" }, { status: 404 });
}
