"use client";

import { useEffect, useRef, useState } from "react";

// Illustration of how a demand zone forms. Invented candles: [open, high, low, close].
const CANDLES = [
  [44, 50, 42, 48], [48, 58, 46, 56], [56, 66, 54, 60], [60, 61, 50, 52], [52, 54, 42, 44],
  [44, 46, 32, 35], [35, 56, 34, 54], [54, 78, 53, 76], [76, 90, 74, 87], [87, 89, 74, 76],
  [76, 78, 58, 60], [60, 62, 44, 48], [48, 66, 43, 64],
];
const x = (i: number) => 24 + i * 38;
const y = (p: number) => 250 - p * 2.5;

// The story plays in steps: candles one by one, then the four labels, a pause, and again.
const HIGH = CANDLES.length; // earlier high line and label 1
const ZONE = HIGH + 1; // label 2 and the zone
const BREAK = HIGH + 2; // label 3
const RETURN = HIGH + 3; // label 4
const LAST = RETURN + 6; // hold the finished picture for a moment
const TICK = 420;

export default function ZoneDiagram() {
  const [step, setStep] = useState(LAST);
  const ref = useRef<SVGSVGElement>(null);
  // Runs only while the diagram is on screen, so it costs nothing elsewhere on the page.
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches || !ref.current) return;
    let id: ReturnType<typeof setInterval> | undefined;
    const seen = new IntersectionObserver(([entry]) => {
      clearInterval(id);
      if (entry.isIntersecting) id = setInterval(() => setStep((s) => (s >= LAST ? 0 : s + 1)), TICK);
    });
    seen.observe(ref.current);
    return () => {
      seen.disconnect();
      clearInterval(id);
    };
  }, []);
  const show = (at: number) => ({ opacity: step >= at ? 1 : 0, transition: "opacity 400ms, transform 400ms" });

  return (
    <svg ref={ref} viewBox="0 0 520 250" className="w-full text-[13px]" role="img" aria-label="A falling candle is followed by a strong rise above the earlier high. The falling candle's range becomes the demand zone, and price later returns to it.">
      <rect
        x={x(5) - 12}
        y={y(46)}
        width={520 - x(5) + 12}
        height={y(32) - y(46)}
        className="fill-bull"
        opacity={0.25}
        style={{ transformBox: "fill-box", transformOrigin: "left", transform: `scaleX(${step >= ZONE ? 1 : 0})`, transition: "transform 900ms ease-out" }}
      />
      <line x1={x(2)} x2={x(8)} y1={y(66)} y2={y(66)} className="stroke-muted" strokeDasharray="5 4" style={show(HIGH)} />
      {CANDLES.map(([o, h, l, c], i) => (
        <g
          key={i}
          className={c >= o ? "fill-bull stroke-bull" : "fill-bear stroke-bear"}
          strokeWidth={1.5}
          style={{ ...show(i), transformBox: "fill-box", transformOrigin: "bottom", transform: step >= i ? "none" : "translateY(10px)" }}
        >
          <line x1={x(i)} x2={x(i)} y1={y(h)} y2={y(l)} />
          <rect x={x(i) - 8} width={16} y={y(Math.max(o, c))} height={Math.abs(o - c) * 2.5} />
        </g>
      ))}
      {/* A ring around the falling candle once it becomes the zone */}
      <circle cx={x(5)} cy={y(40)} r={20} fill="none" className="stroke-accent" strokeWidth={1.5} style={show(ZONE)} />
      <text x={x(2) - 10} y={y(66) - 8} textAnchor="middle" className="fill-ink" style={show(HIGH)}>1. Earlier high</text>
      <text x={x(5)} y={y(32) + 20} textAnchor="middle" className="fill-ink" style={show(ZONE)}>2. Last falling candle</text>
      <text x={x(7) - 14} y={y(87)} textAnchor="end" className="fill-ink" style={show(BREAK)}>3. Strong break</text>
      <text x={x(12) + 10} y={y(32) + 20} textAnchor="end" className="fill-ink" style={show(RETURN)}>4. Price returns</text>
    </svg>
  );
}
