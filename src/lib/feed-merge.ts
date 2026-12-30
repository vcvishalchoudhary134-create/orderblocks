import type { Candle } from "./engine";

// Today's candles, as one server passes them to the others (feed-share.ts).
// Only type imports, so the tests can run this file directly.

export type Today = Record<string, Candle[]>;

const day = (t: number) => Math.floor((t + 19800) / 86400);
// Five sessions and a little more, so a server that runs for days does not keep growing.
const KEEP = 450;

// The candles of the newest session, for every stock that has some.
export function todayOf(all: Iterable<[string, Candle[]]>): Today {
  const list = [...all].filter(([, c]) => c.length);
  const latest = Math.max(...list.map(([, c]) => day(c.at(-1)!.t)));
  return Object.fromEntries(list.map(([s, c]) => [s, c.filter((k) => day(k.t) === latest)] as const).filter(([, c]) => c.length));
}

// Puts another server's candles for the day into this server's. Prices that arrived here after the other server
// loaded its candles are kept.
export function mergeToday(own: Candle[], today: Candle[]): Candle[] {
  if (!today.length) return own;
  const first = day(today[0].t);
  // This server already has a newer session.
  if (own.length && day(own.at(-1)!.t) > first) return own;
  const last = today.at(-1)!;
  const same = own.find((k) => k.t === last.t);
  const joined = same ? { ...last, h: Math.max(last.h, same.h), l: Math.min(last.l, same.l), c: same.c, v: Math.max(last.v ?? 0, same.v ?? 0) } : last;
  return [...own.filter((k) => day(k.t) < first), ...today.slice(0, -1), joined, ...own.filter((k) => k.t > last.t)].slice(-KEEP);
}
