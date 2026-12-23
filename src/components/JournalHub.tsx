"use client";

import { useEffect, useRef, useState } from "react";
import Journal from "./Journal";

// The kit's everyday pages, opened inside one frame by their hash, beside the calendar journal.
const TABS = [
  ["journal", "Trade Journal"],
  ["check", "Daily Checklist"],
  ["daily", "Daily Review"],
  ["psych", "Psychology"],
  ["calendar", "Calendar"],
] as const;
type Tab = (typeof TABS)[number][0];
const isTab = (v: unknown): v is Tab => TABS.some(([id]) => id === v);

export default function JournalHub({ userId, start }: { userId: number; start?: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  // The open tab lives in the URL (?tab=), so a refresh lands on the same page.
  const first: Tab = isTab(start) ? start : "journal";
  const [tab, setTab] = useState<Tab>(first);
  // The kit's demo banner is hidden inside OrderBlocks, so its "clear demo" action lives here instead.
  const [demo, setDemo] = useState(false);
  useEffect(() => {
    const check = () => {
      try {
        setDemo(!!JSON.parse(localStorage.getItem("trk2027") ?? "{}").demo);
      } catch {
        setDemo(false);
      }
    };
    check();
    const id = setInterval(check, 2000);
    return () => clearInterval(id);
  }, []);
  const clearDemo = () => frame.current?.contentDocument?.querySelector<HTMLButtonElement>('[data-a="cleardemo"]')?.click();
  const open = (id: Tab) => {
    setTab(id);
    history.replaceState(null, "", id === "journal" ? location.pathname : `?tab=${id}`);
    if (id === "calendar") return;
    // A full URL: a bare "#id" would resolve against this page, not the kit's.
    const kit = frame.current?.contentWindow;
    kit?.location.replace(new URL(`#${id}`, kit.location.href).href);
  };
  return (
    <div className="flex h-dvh flex-col pb-16 md:pb-0 md:pl-[64px]">
      <header className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-white/10 px-4 py-2.5 min-h-12 pr-16 sm:pr-72">
        <h1 className="font-display text-lg font-bold">Journal</h1>
        <div role="tablist" aria-label="Journal pages" className="flex overflow-x-auto rounded-lg border border-white/10 bg-white/[0.03] p-0.5 text-sm">
          {TABS.map(([id, label]) => (
            <button
              key={id} role="tab" aria-selected={tab === id} onClick={() => open(id)}
              className="cursor-pointer whitespace-nowrap rounded-md px-3.5 py-1.5 text-muted transition hover:text-ink aria-selected:bg-white/10 aria-selected:font-semibold aria-selected:text-ink"
            >
              {label}
            </button>
          ))}
        </div>
        {demo && (
          <button onClick={clearDemo} className="ml-auto cursor-pointer rounded-md border border-white/10 px-3 py-1 text-xs text-muted hover:border-white/25 hover:text-ink">
            Clear demo data
          </button>
        )}
      </header>
      {/* The frame stays loaded while the calendar is shown, so switching back is instant. */}
      <iframe
        ref={frame} src={`/app/toolkit/files/dashboard.html?embed#${first === "calendar" ? "journal" : first}`} title="Journal"
        className={`min-h-0 w-full flex-1 ${tab === "calendar" ? "hidden" : ""}`}
      />
      {tab === "calendar" && <div className="min-h-0 flex-1 overflow-y-auto"><Journal userId={userId} bare /></div>}
    </div>
  );
}
