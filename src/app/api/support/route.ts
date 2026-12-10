import { currentUser } from "@/lib/auth";
import { supportSummary } from "@/lib/support";

// The signed-in user's tickets at a glance, for the Support menu item and the bell in the app header.
export async function GET() {
  const user = await currentUser();
  if (!user) return Response.json({ error: "Sign in first." }, { status: 401 });
  try {
    return Response.json(await supportSummary(user.id), { headers: { "cache-control": "no-store" } });
  } catch {
    return Response.json({ tickets: 0, open: 0, unread: 0, latest: [] });
  }
}
