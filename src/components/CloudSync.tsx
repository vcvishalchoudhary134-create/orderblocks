"use client";

import { useEffect } from "react";

// Copies the journal and toolkit data between this browser and the account, so it follows you to other devices.
// The newest copy wins. Changes are sent a few seconds after they are made.
const OWNER = "cloud-owner";
const stamp = (key: string) => `cloud-at:${key}`;
const EVERY = 4000;

export default function CloudSync({ userId }: { userId: number }) {
  useEffect(() => {
    const keys = ["trk2027", `journal-${userId}`];
    const synced = new Map<string, string | null>();
    let stopped = false;
    let ready = false;

    const push = async (key: string, value: string, keepalive = false) => {
      synced.set(key, value);
      const response = await fetch("/api/store", {
        method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify({ key, value, user: userId }), keepalive,
      }).catch(() => null);
      if (response?.ok) localStorage.setItem(stamp(key), String((await response.json()).at));
      // Try again on the next round.
      else synced.delete(key);
    };

    const pull = async () => {
      const response = await fetch("/api/store").catch(() => null);
      if (!response?.ok || stopped) return;
      const server = (await response.json()) as Record<string, { value: string; at: number }>;
      // Data left in this browser by a different account is not copied into this one.
      const owner = localStorage.getItem(OWNER);
      const foreign = owner !== null && owner !== String(userId);
      const changed: string[] = [];
      for (const key of keys) {
        const local = localStorage.getItem(key);
        const saved = server[key];
        if (saved && (foreign || local === null || saved.at > Number(localStorage.getItem(stamp(key)) ?? 0))) {
          if (local !== saved.value) {
            localStorage.setItem(key, saved.value);
            changed.push(key);
          }
          localStorage.setItem(stamp(key), String(saved.at));
          synced.set(key, saved.value);
        } else if (foreign && !saved) {
          if (local !== null) {
            localStorage.removeItem(key);
            changed.push(key);
          }
          localStorage.removeItem(stamp(key));
          synced.set(key, null);
        } else synced.set(key, saved?.value ?? null);
      }
      localStorage.setItem(OWNER, String(userId));
      ready = true;
      if (!changed.length) return;
      // Let the journal pages and the toolkit pick up the new data.
      for (const key of changed) window.dispatchEvent(new StorageEvent("storage", { key }));
      for (const frame of document.querySelectorAll("iframe"))
        if (frame.src.includes("/app/toolkit/files/")) frame.contentWindow?.location.reload();
    };

    const check = (keepalive = false) => {
      if (!ready) return;
      for (const key of keys) {
        const value = localStorage.getItem(key);
        if (value !== null && value !== synced.get(key) && (!keepalive || value.length < 60_000)) void push(key, value, keepalive);
      }
    };

    void pull();
    const timer = setInterval(() => check(), EVERY);
    const leave = () => check(true);
    addEventListener("pagehide", leave);
    return () => {
      stopped = true;
      clearInterval(timer);
      removeEventListener("pagehide", leave);
      check();
    };
  }, [userId]);
  return null;
}
