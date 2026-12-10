import { after, type NextRequest } from "next/server";
import { currentUser, hasFullAccess } from "@/lib/auth";
import { detail, ensureFresh, ready, scan } from "@/lib/feed";

export async function GET(request: NextRequest) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in first" }, { status: 401 });
  // Saved candles first, so there is data at once; refreshing carries on after the response is sent.
  await ready();
  after(() => ensureFresh());
  const q = request.nextUrl.searchParams;
  const symbol = q.get("symbol") ?? "";
  if (!await hasFullAccess(user) && !scan(false).rows.some((r) => r.symbol === symbol))
    return Response.json({ error: "Premium only" }, { status: 403 });
  const data = detail(symbol, q.get("tf") === "15" ? 15 : q.get("tf") === "60" ? 60 : 5);
  return data ? Response.json(data) : Response.json({ error: "Not loaded" }, { status: 404 });
}
