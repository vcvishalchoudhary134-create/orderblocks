"use client";

import { useEffect, useRef } from "react";

// Plays a silent clip on repeat, skipping its first seconds (the page loading in the recording).
// People who ask for less motion see the poster image instead.
export default function LoopVideo({ src, poster, start, label }: { src: string; poster: string; start: number; label: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const restart = () => {
      video.currentTime = start;
      void video.play().catch(() => {});
    };
    const check = () => {
      if (video.currentTime < start || video.currentTime > video.duration - 0.3) restart();
    };
    video.addEventListener("loadedmetadata", restart);
    video.addEventListener("timeupdate", check);
    if (video.readyState >= 1) restart();
    return () => {
      video.removeEventListener("loadedmetadata", restart);
      video.removeEventListener("timeupdate", check);
    };
  }, [start]);
  return <video ref={ref} src={src} poster={poster} muted playsInline preload="auto" aria-label={label} className="block w-full" />;
}
