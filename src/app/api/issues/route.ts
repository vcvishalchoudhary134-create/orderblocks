import { report } from "@/lib/issues";

// Errors from people's browsers (see ErrorReporter). Limited per address so it cannot be flooded.
const seen = new Map<string, number[]>();

export async function POST(request: Request) {
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "local";
  const now = Date.now();
  const recent = (seen.get(ip) ?? []).filter((t) => t > now - 600_000);
  if (recent.length >= 20) return new Response(null, { status: 429 });
  seen.set(ip, [...recent, now]);
  if (seen.size > 5000) seen.clear();
  const text = await request.text();
  if (text.length > 4000) return new Response(null, { status: 413 });
  const body = (() => {
    try {
      return JSON.parse(text) as { message?: unknown; path?: unknown; stack?: unknown };
    } catch {
      return null;
    }
  })();
  if (!body?.message) return new Response(null, { status: 400 });
  await report("browser", String(body.message), String(body.path ?? ""), String(body.stack ?? ""));
  return new Response(null, { status: 204 });
}
