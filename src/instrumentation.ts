// Runs once when the server starts. The Telegram loop needs a long-running Node server (next start), which this app uses.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startTelegram } = await import("./lib/telegram");
    startTelegram();
  }
}
