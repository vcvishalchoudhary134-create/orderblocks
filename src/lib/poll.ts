// When a page that shows market data should ask the server again. Used by the scanner and the app home page.

// Market hours as the server counts them (src/lib/feed.ts marketOpen): weekdays 09:15 to 15:35 IST.
const OPEN_MIN = 555;
const CLOSE_MIN = 935;

// How long to wait while the market is closed: 10 min in the hour after the close, else until the next open.
export function closedWait(now: number) {
  const ist = new Date(now + 19800_000);
  const minutes = ist.getUTCHours() * 60 + ist.getUTCMinutes();
  const weekday = ist.getUTCDay() % 6 !== 0;
  if (weekday && minutes >= CLOSE_MIN && minutes < CLOSE_MIN + 60) return 10 * 60_000;
  // The next weekday 09:15 IST, plus a few seconds for the server to start its refresh.
  const open = new Date(ist);
  open.setUTCHours(0, OPEN_MIN, 5, 0);
  if (!(weekday && minutes < OPEN_MIN)) open.setUTCDate(open.getUTCDate() + 1);
  while (open.getUTCDay() % 6 === 0) open.setUTCDate(open.getUTCDate() + 1);
  return Math.max(60_000, open.getTime() - ist.getTime());
}
