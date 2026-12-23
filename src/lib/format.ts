import type { Zone } from "./engine";

export const price = (n: number) =>
  n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const percent = (n: number) => `${n < 0 ? "−" : "+"}${Math.abs(n).toFixed(2)}%`;

export const clock = (t: number, withDate = false) =>
  new Date(t * 1000).toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    ...(withDate && { day: "numeric", month: "short" }),
  });

export const date = (ms: number) =>
  new Date(ms).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", year: "numeric" });

// Distance from price to the zone's near edge, in percent. 0 means price is inside it.
export const distance = (at: number, z: Zone) =>
  (Math.max(0, z.side === "demand" ? at - z.top : z.bottom - at) / at) * 100;

export const AT_ZONE = 0.15;

// Stocks on each side of the dashboard board: the top 3 as charts, the rest as tiles.
export const BOARD_SIZE = 20;

// Relative volume, e.g. "2.4×". At HIGH_RVOL and above it is shown highlighted.
export const HIGH_RVOL = 2;
export const rvolLabel = (n: number | null) => (n === null ? "–" : `${n >= 10 ? Math.round(n) : n.toFixed(1)}×`);

export const distanceLabel = (d: number) =>
  d === 0 ? "inside zone" : d <= AT_ZONE ? "at zone" : `${d.toFixed(1)}% away`;
