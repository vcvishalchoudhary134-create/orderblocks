import { upstoxKey, upstoxReady } from "./upstox";

// Upstox's live market feed (WebSocket, protobuf). One connection carries every tick for every stock, so prices
// move in real time without spending the REST rate limit. Only the LTPC part of the message is decoded:
//   FeedResponse { type = 1; map<string, Feed> feeds = 2; int64 currentTs = 3 }
//   Feed { LTPC ltpc = 1; ... }   LTPC { double ltp = 1; int64 ltt = 2; int64 ltq = 3; double cp = 4 }

export type Tick = { price: number; t: number };
type Listener = (symbol: string, tick: Tick) => void;
type State = { socket: WebSocket | null; connecting: boolean; ticks: Map<string, Tick>; listeners: Set<Listener>; checker?: ReturnType<typeof setInterval> };

const store = globalThis as unknown as { upstoxStream?: State };
const state: State = (store.upstoxStream ??= { socket: null, connecting: false, ticks: new Map(), listeners: new Set() });

export const liveTick = (symbol: string) => state.ticks.get(symbol);
export const streaming = () => state.socket?.readyState === WebSocket.OPEN;
export const onTick = (listener: Listener) => state.listeners.add(listener);

// Minimal protobuf reading: each field is [number, wire type, value].
function* fields(buf: Uint8Array) {
  const view = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let pos = 0;
  const varint = () => {
    let n = 0;
    let scale = 1;
    for (;;) {
      const b = buf[pos++];
      n += (b & 0x7f) * scale;
      if (b < 0x80) return n;
      scale *= 128;
    }
  };
  while (pos < buf.length) {
    const key = varint();
    const [no, wire] = [Math.floor(key / 8), key & 7];
    if (wire === 0) yield [no, wire, varint()] as const;
    else if (wire === 1) {
      yield [no, wire, view.getFloat64(pos, true)] as const;
      pos += 8;
    } else if (wire === 2) {
      const len = varint();
      yield [no, wire, buf.subarray(pos, pos + len)] as const;
      pos += len;
    } else if (wire === 5) pos += 4;
    else return;
  }
}

function decode(buf: Uint8Array) {
  const out: [string, Tick][] = [];
  for (const [no, , entry] of fields(buf)) {
    if (no !== 2 || !(entry instanceof Uint8Array)) continue;
    let key = "";
    let tick: Tick | null = null;
    for (const [n, , v] of fields(entry)) {
      if (n === 1 && v instanceof Uint8Array) key = new TextDecoder().decode(v);
      if (n === 2 && v instanceof Uint8Array)
        for (const [f, , ltpc] of fields(v)) {
          if (f !== 1 || !(ltpc instanceof Uint8Array)) continue;
          let price = 0;
          let t = 0;
          for (const [g, , x] of fields(ltpc)) {
            if (g === 1 && typeof x === "number") price = x;
            if (g === 2 && typeof x === "number") t = Math.floor(x / 1000);
          }
          if (price) tick = { price, t };
        }
    }
    if (key && tick) out.push([key, tick]);
  }
  return out;
}

async function connect(symbols: string[]) {
  if (state.connecting || state.socket) return;
  state.connecting = true;
  try {
    const res = await fetch("https://api.upstox.com/v3/feed/market-data-feed/authorize", {
      headers: { Authorization: `Bearer ${process.env.UPSTOX_ACCESS_TOKEN}`, Accept: "application/json" },
      signal: AbortSignal.timeout(15_000),
    });
    const url = (await res.json()).data?.authorized_redirect_uri;
    if (!url) throw new Error(`authorize failed (${res.status})`);
    const bySymbol = new Map(symbols.map((s) => [upstoxKey(s), s]));
    const socket = new WebSocket(url);
    socket.binaryType = "arraybuffer";
    socket.onopen = () => {
      const request = { guid: crypto.randomUUID(), method: "sub", data: { mode: "ltpc", instrumentKeys: [...bySymbol.keys()] } };
      socket.send(new TextEncoder().encode(JSON.stringify(request)));
    };
    socket.onmessage = (e) => {
      if (!(e.data instanceof ArrayBuffer)) return;
      for (const [key, tick] of decode(new Uint8Array(e.data))) {
        const symbol = bySymbol.get(key);
        if (!symbol) continue;
        state.ticks.set(symbol, tick);
        state.listeners.forEach((fn) => fn(symbol, tick));
      }
    };
    socket.onclose = () => {
      if (state.socket === socket) state.socket = null;
    };
    socket.onerror = () => socket.close();
    state.socket = socket;
  } catch (e) {
    console.error("[upstox stream]", e instanceof Error ? e.message : e);
  } finally {
    state.connecting = false;
  }
}

// Kept open while the market is open (and reconnected if it drops), closed outside market hours.
export function startStream(symbols: string[], marketOpen: () => boolean) {
  if (!upstoxReady() || state.checker) return;
  const check = () => {
    if (marketOpen()) void connect(symbols);
    else if (state.socket) {
      state.socket.close();
      state.socket = null;
    }
  };
  state.checker = setInterval(check, 15_000);
  check();
}
