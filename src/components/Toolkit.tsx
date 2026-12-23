"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { User } from "@/lib/auth";
import { type Sections } from "@/lib/kit";
import AppBar from "./AppBar";
import StarterLock from "./StarterLock";

const DOWNLOADS = [
  ["Excel workbook", "trader-reset-kit-2027.xlsx"],
  ["Printable workbook", "trader-reset-kit-workbook.pdf"],
  ["User guide", "trader-reset-kit-user-guide.pdf"],
] as const;

// Kit pages under a header of tabs, like Journal. `lead`: a tab that is a link to another page (Guides).
export default function Toolkit({ user, title, sections, downloads = false, start, lead, locked = false }: {
  user: User;
  title: string;
  sections: Sections;
  downloads?: boolean;
  start?: string;
  lead?: [string, string];
  // Starter: shown blurred behind a lock.
  locked?: boolean;
}) {
  const items = sections.flatMap(([, list]) => list);
  const first = items[0][0];
  const begin = items.some(([id]) => id === start) ? start! : first;
  const frame = useRef<HTMLIFrameElement>(null);
  const [page, setPage] = useState(begin);

  // Follow the kit when it changes page by itself (links inside it).
  useEffect(() => {
    const el = frame.current;
    const sync = () => setPage(el?.contentWindow?.location.hash.slice(1) || first);
    const attach = () => el?.contentWindow?.addEventListener("hashchange", sync);
    el?.addEventListener("load", attach);
    attach();
    return () => el?.removeEventListener("load", attach);
  }, [first]);

  // Keep the open tab in the URL (?p=), so a refresh lands on the same page.
  useEffect(() => {
    history.replaceState(null, "", page === first ? location.pathname : `?p=${page}`);
  }, [page, first]);

  const open = (id: string) => {
    // A full URL: a bare "#id" would resolve against this page, not the kit's.
    const kit = frame.current?.contentWindow;
    kit?.location.replace(new URL(`#${id}`, kit.location.href).href);
    setPage(id);
  };

  return (
    <>
      <AppBar user={user} />
      {locked ? (
        <div className="pb-16 md:pb-0 md:pl-[64px]">
          <StarterLock title="Risk tools are in Pro" text="Position size, risk per trade and the daily loss stop. Pro also opens every F&O stock and the journal.">
            <PageTabs title={title} lead={lead} tabs={items} active={page} onOpen={() => {}} downloads={false} />
            <div className="h-[70vh] bg-white/[0.03]" />
          </StarterLock>
        </div>
      ) : (
      <div className="flex h-dvh flex-col pb-16 md:pb-0 md:pl-[64px]">
        <PageTabs title={title} lead={lead} tabs={items} active={page} onOpen={open} downloads={downloads} />
        <iframe ref={frame} src={`/app/toolkit/files/dashboard.html?embed#${begin}`} title={title} className="min-h-0 w-full flex-1" />
      </div>
      )}
    </>
  );
}

const tab =
  "cursor-pointer whitespace-nowrap rounded-md px-3.5 py-1.5 text-muted transition hover:text-ink aria-selected:bg-white/10 aria-selected:font-semibold aria-selected:text-ink aria-[current]:bg-white/10 aria-[current]:font-semibold aria-[current]:text-ink";

// The page title, its tabs, and the kit's downloads on the right. Tabs either switch the frame (onOpen)
// or, on pages without it, link to the kit page that shows them (href).
export function PageTabs({ title, heading = true, lead, tabs, active, onOpen, href, downloads }: {
  title: string;
  // false where the page below has its own main heading.
  heading?: boolean;
  lead?: [string, string];
  tabs: [string, string][];
  active?: string;
  onOpen?: (id: string) => void;
  href?: string;
  downloads?: boolean;
}) {
  return (
    <header className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b border-white/10 px-4 py-2.5 min-h-12 pr-16 sm:pr-72">
      {heading ? <h1 className="font-display text-lg font-bold">{title}</h1> : <p className="font-display text-lg font-bold">{title}</p>}
      <div role="tablist" aria-label={title} className="flex max-w-full overflow-x-auto rounded-lg border border-white/10 bg-white/[0.03] p-0.5 text-sm">
        {lead && (
          <Link href={lead[1]} aria-current={active === undefined ? "page" : undefined} className={tab}>{lead[0]}</Link>
        )}
        {tabs.map(([id, label]) =>
          onOpen ? (
            <button key={id} role="tab" aria-selected={active === id} onClick={() => onOpen(id)} className={tab}>{label}</button>
          ) : (
            <Link key={id} href={`${href}?p=${id}`} className={tab}>{label}</Link>
          ),
        )}
      </div>
      {downloads && (
        <span className="flex items-center gap-1 text-xs md:ml-auto">
          <span className="mr-1 font-mono text-[10px] uppercase tracking-[0.16em] text-muted">Downloads</span>
          {DOWNLOADS.map(([label, file]) => (
            <a key={file} href={`/app/toolkit/files/${file}`} download className="flex items-center gap-1.5 rounded-md border border-white/10 px-2.5 py-1 text-muted hover:border-white/25 hover:text-ink">
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden><path d="M12 4v12M6 11l6 6 6-6M5 20h14" /></svg>
              {label}
            </a>
          ))}
        </span>
      )}
    </header>
  );
}
