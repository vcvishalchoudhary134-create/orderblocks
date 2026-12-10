import type { NextRequest } from "next/server";
import { currentUser, hasFullAccess } from "@/lib/auth";
import { detail, scan } from "@/lib/feed";

// The forming 5-minute candle of one stock, read from memory: an open chart asks for it every second.
export async function GET(request: NextRequest) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in first" }, { status: 401 });
  const symbol = request.nextUrl.searchParams.get("symbol") ?? "";
  if (!await hasFullAccess(user) && !scan(false).rows.some((r) => r.symbol === symbol))
    return Response.json({ error: "Premium only" }, { status: 403 });
  const last = detail(symbol, 5)?.candles.at(-1);
  return last ? Response.json(last) : Response.json({ error: "Not loaded" }, { status: 404 });
}
