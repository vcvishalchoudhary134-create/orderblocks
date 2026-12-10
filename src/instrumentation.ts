// Runs once when the server starts. The Telegram loop needs a long-running Node server (next start), which this app uses.
export async function register() {
  // Not on Vercel: functions there stop between requests, so the loop would not keep running.
  if (process.env.NEXT_RUNTIME === "nodejs" && !process.env.VERCEL) {
    const { startTelegram } = await import("./lib/telegram");
    startTelegram();
  }
}
