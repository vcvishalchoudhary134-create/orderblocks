import type { NextRequest } from "next/server";
import { currentUser, isPaid } from "@/lib/auth";
import NSE from "@/lib/nse-stocks.json";

const LIST = Object.entries(NSE as Record<string, string[]>).map(([symbol, [, name]]) => ({ symbol, name, upper: name.toUpperCase() }));

// Any NSE stock by symbol or name, for the search box: symbols that start with the text first, then names.
export async function GET(request: NextRequest) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in first" }, { status: 401 });
  if (!isPaid(user)) return Response.json({ error: "Choose a plan first" }, { status: 402 });
  const q = (request.nextUrl.searchParams.get("q") ?? "").trim().toUpperCase();
  if (q.length < 2) return Response.json([]);
  const rank = (s: (typeof LIST)[number]) => (s.symbol === q ? 0 : s.symbol.startsWith(q) ? 1 : s.upper.startsWith(q) ? 2 : s.symbol.includes(q) || s.upper.includes(q) ? 3 : 9);
  const found = LIST.map((s) => ({ s, r: rank(s) })).filter((x) => x.r < 9).sort((a, b) => a.r - b.r || a.s.symbol.localeCompare(b.s.symbol));
  return Response.json(found.slice(0, 12).map(({ s }) => ({ symbol: s.symbol, name: s.name })));
}
