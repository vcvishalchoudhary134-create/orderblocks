// Keeps calls to a price source under its limits. A call waits for its turn, but never longer than maxWait:
// waiting without an end kept servers running until the host stopped them (5 minutes each on Vercel), and used
// up its monthly allowance. No local imports, so the tests can run this file directly.

export class NoSlot extends Error {}

type Clock = { now: () => number; sleep: (ms: number) => Promise<unknown> };
const real: Clock = { now: () => Date.now(), sleep: (ms) => new Promise((done) => setTimeout(done, ms)) };

// `limits` are [window in ms, calls allowed in it]. `calls` holds the times of past calls, oldest first.
export async function slot(calls: number[], limits: [number, number][], maxWait: number, clock = real) {
  const longest = Math.max(...limits.map(([ms]) => ms));
  const giveUpAt = clock.now() + maxWait;
  for (;;) {
    const now = clock.now();
    while (calls.length && calls[0] <= now - longest) calls.shift();
    // In each full window, the call that has to grow old before there is room again.
    const freeAt = Math.max(now, ...limits.map(([ms, most]) => (calls.length >= most ? calls[calls.length - most] + ms : now)));
    if (freeAt <= now) {
      calls.push(now);
      return;
    }
    if (freeAt > giveUpAt) throw new NoSlot("No call to the price source is free soon enough.");
    await clock.sleep(freeAt - now);
  }
}
