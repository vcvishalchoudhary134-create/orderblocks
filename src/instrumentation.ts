// Runs once when the server starts. The Telegram loop needs a long-running Node server (next start), which this app uses.
export async function register() {
  // Not on Vercel: functions there stop between requests, so the loop would not keep running.
  if (process.env.NEXT_RUNTIME === "nodejs" && !process.env.VERCEL) {
    const { startTelegram } = await import("./lib/telegram");
    startTelegram();
  }
}

// Every server error (pages, routes, server actions, proxy) goes to the issues list on the admin page.
export async function onRequestError(error: unknown, request: { path: string; method: string }, context: { routeType: string }) {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { report } = await import("./lib/issues");
  const e = error instanceof Error ? error : new Error(String(error));
  // The browser closed or left while the page was still streaming: nothing failed on the server.
  if (/destination stream errored|aborted|ECONNRESET/i.test(e.message)) return;
  const digest = typeof error === "object" && error && "digest" in error ? ` digest ${String(error.digest)}` : "";
  const stack = (e.stack ?? "").split("\n").slice(1, 4).map((l) => l.trim()).join(" | ");
  await report("server", e.message, `${request.method} ${request.path}`, `${context.routeType}${digest}${stack ? ` · ${stack}` : ""}`);
}
