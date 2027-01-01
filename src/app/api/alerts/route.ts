import { after, type NextRequest } from "next/server";
import { currentUser, viewedUser } from "@/lib/auth";
import { ensureFresh, ready } from "@/lib/feed";
import { limiter } from "@/lib/allow";
import { alertPage, hasAlerts } from "@/lib/member-alerts";

export const maxDuration = 120;

// The page asks once a minute; the rest is room for more tabs, changing days and adding stocks.
const mayAsk = limiter(60, 60_000);

// One day of the member's own alerts with the results of every saved day, for Pro + Telegram (?day=2027-01-01,
// else today). Asking for today also looks for new ones: nothing is recorded while nobody asks.
export async function GET(request: NextRequest) {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in first" }, { status: 401 });
  if (!hasAlerts(user)) return Response.json({ error: "Alerts come with Pro + Telegram" }, { status: 403 });
  if (!mayAsk(user.id)) return Response.json({ error: "Too many requests. Wait a minute." }, { status: 429 });
  await ready();
  // An admin looking at an account does not add to its history.
  const page = await alertPage(user.id, request.nextUrl.searchParams.get("day"), !(await viewedUser()));
  if (page.picks.length && page.day === page.today) after(() => ensureFresh());
  return Response.json(page, { headers: { "cache-control": "no-store" } });
}
