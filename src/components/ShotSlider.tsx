"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

// Screenshots of the app that change every few seconds; the dots pick one, and hovering pauses it.
export default function ShotSlider({ slides }: { slides: { src: string; title: string; text: string }[] }) {
  const [at, setAt] = useState(0);
  const [paused, setPaused] = useState(false);
  useEffect(() => {
    if (paused || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = setInterval(() => setAt((i) => (i + 1) % slides.length), 4500);
    return () => clearInterval(id);
  }, [paused, slides.length]);
  const slide = slides[at];
  return (
    <div onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div className="relative aspect-[16/10] overflow-hidden rounded-2xl border border-white/10 bg-black shadow-[0_40px_100px_-40px_black,0_0_80px_-50px_var(--accent)]">
        {slides.map((s, i) => (
          <Image
            key={s.src} src={s.src} alt={s.title} fill sizes="(min-width: 1024px) 560px, 0px" priority={i === 0}
            className={`object-cover object-top transition-opacity duration-700 ${i === at ? "opacity-100" : "opacity-0"}`}
          />
        ))}
        <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-linear-to-t from-black/90 via-black/55 to-transparent" />
        {/* The caption sits on the screenshot, over the dark fade at its foot. */}
        <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5">
          <div aria-live="polite" className="min-w-0 [text-shadow:0_1px_8px_rgba(0,0,0,.8)]">
            <p className="font-semibold">{slide.title}</p>
            <p className="mt-0.5 text-sm text-ink/80">{slide.text}</p>
          </div>
          <div className="flex shrink-0 gap-1.5 pb-1.5">
            {slides.map((s, i) => (
              <button
                key={s.src} type="button" onClick={() => setAt(i)} aria-label={`Show ${s.title}`} aria-current={i === at}
                className={`h-1.5 cursor-pointer rounded-full transition-all ${i === at ? "w-6 bg-accent" : "w-1.5 bg-white/35 hover:bg-white/60"}`}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
