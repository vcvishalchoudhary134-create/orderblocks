"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

// A silent clip on repeat, skipping its first seconds (the page loading in the recording), over a picture of it.
// The clip is several MB, so the page never waits for it: the picture shows first, and the clip is fetched after
// everything else has loaded. Phones, data saver and people who ask for less motion keep the picture.
export default function LoopVideo({ src, poster, start, label }: { src: string; poster: string; start: number; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  const [load, setLoad] = useState(false);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (saver || !matchMedia("(min-width: 768px) and (prefers-reduced-motion: no-preference)").matches) return;
    let timer: ReturnType<typeof setTimeout>;
    const soon = () => {
      timer = setTimeout(() => setLoad(true), 1500);
    };
    if (document.readyState === "complete") soon();
    else window.addEventListener("load", soon, { once: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener("load", soon);
    };
  }, []);

  const restart = () => {
    const video = ref.current;
    if (!video) return;
    video.currentTime = start;
    void video.play().catch(() => {});
  };
  const check = () => {
    const video = ref.current;
    if (!video) return;
    if (video.currentTime < start || video.currentTime > video.duration - 0.3) restart();
    else if (!playing) setPlaying(true);
  };

  return (
    <div className="relative">
      <Image
        src={poster} alt={label} width={1600} height={900} loading="eager" fetchPriority="high"
        sizes="(min-width: 1100px) 540px, (min-width: 768px) 50vw, 100vw" className="block h-auto w-full"
      />
      {load && (
        <video
          ref={ref} src={src} muted playsInline preload="auto" aria-hidden onLoadedMetadata={restart} onTimeUpdate={check}
          className={`absolute inset-0 size-full transition-opacity duration-500 ${playing ? "opacity-100" : "opacity-0"}`}
        />
      )}
    </div>
  );
}
