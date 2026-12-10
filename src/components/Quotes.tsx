"use client";

import { useEffect, useState } from "react";

// Short lines on discipline and risk, shown while the dashboard loads. Quotes only, never a tip
// on what to buy or sell. Where a line is widely credited to someone but not well sourced, it says so.
export const QUOTES: [text: string, who: string][] = [
  ["Rule No. 1: Never lose money. Rule No. 2: Never forget rule No. 1.", "Warren Buffett"],
  ["Risk comes from not knowing what you're doing.", "Warren Buffett"],
  ["The four most dangerous words in investing are: 'This time it's different.'", "Sir John Templeton"],
  ["The market can stay irrational longer than you can stay solvent.", "Often credited to J. M. Keynes"],
  ["Markets are never wrong, opinions often are.", "Credited to Jesse Livermore"],
  ["There is a time to go long, a time to go short and a time to go fishing.", "Credited to Jesse Livermore"],
  ["It's not whether you're right or wrong, but how much you make when you're right and how much you lose when you're wrong.", "George Soros"],
  ["In investing, what is comfortable is rarely profitable.", "Robert Arnott"],
  ["Plan the trade, and trade the plan.", "Trading proverb"],
  ["Cut your losses short and let your profits run.", "Trading proverb"],
  ["The trend is your friend, until the end when it bends.", "Trading proverb"],
  ["Know where you are wrong before you enter.", "Trading proverb"],
  ["No trade is also a position.", "Trading proverb"],
  ["Price moves to where the orders are. Be patient and let it come to your zone.", "OrderBlocks"],
  ["A level that held once is a level to watch, not a promise.", "OrderBlocks"],
  ["Size the position by the stop, not by the hope.", "OrderBlocks"],
];

// One quote at a time, fading to the next every few seconds. Starts on a random one.
export function RotatingQuote({ every = 6000, className = "" }: { every?: number; className?: string }) {
  const [i, setI] = useState(0);
  const [shown, setShown] = useState(true);
  useEffect(() => {
    // A random start, picked after the first paint so server and browser render the same thing.
    const first = setTimeout(() => setI(Math.floor(Math.random() * QUOTES.length)), 0);
    let fade: ReturnType<typeof setTimeout>;
    const tick = setInterval(() => {
      setShown(false);
      fade = setTimeout(() => {
        setI((n) => (n + 1) % QUOTES.length);
        setShown(true);
      }, 350);
    }, every);
    return () => {
      clearTimeout(first);
      clearTimeout(fade);
      clearInterval(tick);
    };
  }, [every]);
  const [text, who] = QUOTES[i];
  return (
    <figure className={`transition-all duration-300 ${shown ? "translate-y-0 opacity-100" : "translate-y-1 opacity-0"} ${className}`} aria-live="polite">
      <blockquote className="text-balance font-display text-base leading-snug md:text-lg">“{text}”</blockquote>
      <figcaption className="mt-2 text-xs uppercase tracking-[0.16em] text-muted">{who}</figcaption>
    </figure>
  );
}

// Little candles growing and shrinking: the loading sign used across the app.
export function CandleLoader({ className = "" }: { className?: string }) {
  const bars = [["bull", 0], ["bear", 0.15], ["bull", 0.3], ["bull", 0.45], ["bear", 0.6]] as const;
  return (
    <span role="status" aria-label="Loading" className={`inline-flex h-10 items-center gap-1.5 ${className}`}>
      {bars.map(([side, delay], k) => (
        <span key={k} className="relative flex h-full w-2.5 justify-center motion-safe:animate-candle" style={{ animationDelay: `${delay}s` }}>
          <span className={`absolute inset-y-0 w-px ${side === "bull" ? "bg-bull/60" : "bg-bear/60"}`} />
          <span className={`relative my-auto h-3/5 w-full rounded-[3px] ${side === "bull" ? "bg-bull" : "bg-bear"}`} />
        </span>
      ))}
    </span>
  );
}
