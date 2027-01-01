// Lets each key through at most `max` times in `windowMs`. Counted in this server's memory, so with several
// servers running the real limit is a little higher: enough to stop a runaway tab or script.
export function limiter(max: number, windowMs: number) {
  const seen = new Map<number, { from: number; count: number }>();
  return (key: number, now = Date.now()) => {
    if (seen.size > 2000) for (const [k, s] of seen) if (now - s.from >= windowMs) seen.delete(k);
    const s = seen.get(key);
    if (!s || now - s.from >= windowMs) {
      seen.set(key, { from: now, count: 1 });
      return true;
    }
    return ++s.count <= max;
  };
}
