"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { logout } from "@/app/actions";
import type { User } from "@/lib/auth";
import type { SupportSummary } from "@/lib/support";
import CloudSync from "./CloudSync";
import Feedback from "./Feedback";
import { LogoMark } from "./LogoMark";

const ICONS = {
  Home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z",
  Scanner: "M4 19V9M9 19V5M14 19v-7M19 19V8",
  Alerts: "M13 3L5 14h6l-1 7 8-11h-6z",
  Journal: "M6 3h11a2 2 0 0 1 2 2v16H8a2 2 0 0 1-2-2zM10 8h5M10 12h5",
  Guides: "M12 6c-2-2-5-2-8-1v13c3-1 6-1 8 1 2-2 5-2 8-1V5c-3-1-6-1-8 1zm0 0v13",
  Tools: "M4 8h16v11H4zM9 8V5h6v3M4 13h16",
  Premium: "M4 18h16M4 15L3 7l5 4 4-6 4 6 5-4-1 8z",
  Account: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6",
  Admin: "M12 3l8 3v6c0 5-3 8-8 9-5-1-8-4-8-9V6zM9 12l2 2 4-4",
  Support: "M21 12a8 8 0 0 1-11.6 7.1L3 21l1.9-6.4A8 8 0 1 1 21 12zM8.5 10.5h7M8.5 14h4.5",
  Bell: "M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15zM10 20.5a2 2 0 0 0 4 0",
  "Sign out": "M10 4H5v16h5M14 8l4 4-4 4M18 12H9",
};

const item =
  "relative flex w-full cursor-pointer items-center gap-3.5 rounded-lg text-muted transition-colors hover:bg-line/70 hover:text-ink " +
  "aria-[current]:bg-accent/15 aria-[current]:text-accent max-md:flex-col max-md:gap-0.5 max-md:py-1.5 max-md:text-[10px] md:h-11 md:px-[13px]";
const label = "whitespace-nowrap md:opacity-0 md:transition-opacity md:group-hover:opacity-100 md:group-has-[:focus-visible]:opacity-100";

// A slim rail that opens on hover or keyboard focus. On phones, a bar along the bottom.
// With children (a page's own menu), the rail stays open and the menu sits under the main links, as one sidebar.
// The user's tickets, checked when the page changes and every 5 minutes while the tab is visible: the Support link and the bell use it.
function useSupport() {
  const path = usePathname();
  const [summary, setSummary] = useState<SupportSummary | null>(null);
  useEffect(() => {
    let stopped = false;
    const load = () =>
      fetch("/api/support", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : null))
        .then((s: SupportSummary | null) => !stopped && s && setSummary(s))
        .catch(() => {});
    void load();
    const visible = () => !document.hidden && void load();
    const t = setInterval(visible, 5 * 60_000);
    document.addEventListener("visibilitychange", visible);
    // A chat that was just read or answered asks for a fresh count.
    addEventListener("ob-support", load);
    return () => {
      stopped = true;
      clearInterval(t);
      document.removeEventListener("visibilitychange", visible);
      removeEventListener("ob-support", load);
    };
  }, [path]);
  return summary;
}

export default function AppBar({ user, children }: { user: User; children?: React.ReactNode }) {
  const path = usePathname();
  const support = useSupport();
  const wide = !!children;
  const text = wide ? "whitespace-nowrap" : label;
  const links: [keyof typeof ICONS, string][] = [
    ["Home", "/app/home"],
    ["Scanner", "/app"],
    // Open to everyone, and locked there without Pro + Telegram.
    ["Alerts", "/app/alerts"],
    ["Journal", "/app/journal"],
    ["Tools", "/app/toolkit"],
    ["Guides", "/app/guides"],
    ["Premium", "/checkout"],
    ["Account", "/app/account"],
  ];
  // Support shows once the user has opened a ticket.
  if (support?.tickets) links.splice(links.length - 1, 0, ["Support", "/app/support"]);
  if (user.role === "admin") links.push(["Admin", "/admin"]);
  return (
    <>
    <CloudSync userId={user.id} />
    <nav
      data-app
      aria-label="Main"
      className={`group fixed inset-x-0 bottom-0 z-20 flex overflow-hidden border-t border-white/10 bg-panel/60 px-1 backdrop-blur-xl text-sm md:inset-y-0 md:right-auto md:flex-col md:gap-1 md:border-r md:border-t-0 md:px-2 md:py-3 ${
        wide ? "md:w-64" : "md:w-[64px] md:transition-[width] md:duration-200 md:hover:w-[210px] md:hover:shadow-2xl md:has-[:focus-visible]:w-[210px] motion-reduce:transition-none"
      }`}
    >
      <Link href="/" aria-label="Home page" className="mb-4 hidden h-10 items-center gap-3 px-[10px] md:flex">
        <span className="shrink-0"><LogoMark size={28} /></span>
        <span className={`${text} font-display text-lg font-bold`}>OrderBlocks</span>
      </Link>
      {/* On wide bars the links and the page's menu scroll together; the user and sign out stay at the bottom. */}
      <div className={`contents ${wide ? "md:flex md:min-h-0 md:flex-1 md:flex-col md:gap-1 md:overflow-y-auto md:pb-2 [scrollbar-width:thin]" : ""}`}>
        {links.map(([name, href]) => (
          <div key={href} className="contents">
            <MenuLink href={href} aria-current={path === href || (href !== "/app" && path.startsWith(`${href}/`)) || (href === "/app/guides" && path === "/app/growth") ? "page" : undefined} className={`${item} ${name === "Premium" ? "max-md:hidden" : ""} shrink-0`}>
              <Icon name={name} /><span className={text}>{name}</span>
              {name === "Support" && support && <SupportCount open={support.open} unread={support.unread} />}
            </MenuLink>
          </div>
        ))}
      </div>
      <div className={`hidden md:block ${wide ? "" : "md:mt-auto"}`}>
        <Feedback className={`${item} !text-accent/90`} text={text} />
      </div>
      {/* Phones keep sign out in the bottom bar; larger screens use the menu at the top right. */}
      <form action={logout} className="w-full md:hidden">
        <button className={item}><Icon name="Sign out" /><span className={text}>Sign out</span></button>
      </form>
    </nav>
    <UserMenu user={user} support={support} />
    </>
  );
}

// The signed-in user at the top right of every app page: name, plan and sign out.
function UserMenu({ user, support }: { user: User; support: SupportSummary | null }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("pointerdown", away);
    addEventListener("keydown", key);
    return () => {
      removeEventListener("pointerdown", away);
      removeEventListener("keydown", key);
    };
  }, [open]);
  // Every app page header is at least 48px tall (min-h-12); this 32px row sits in its middle (8px from the top).
  return (
    <div className="fixed right-3 top-2 z-40 flex items-start gap-2">
    <Bell support={support} />
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu" aria-label={`Account menu for ${user.name}`}
        className="flex h-8 cursor-pointer items-center gap-2 rounded-full border border-white/10 bg-panel/70 pl-1 pr-3 text-sm backdrop-blur-xl transition hover:border-white/25"
      >
        <span aria-hidden className="grid size-6 place-items-center rounded-full bg-accent text-xs font-bold text-page">{user.name[0].toUpperCase()}</span>
        <span className="hidden max-w-32 truncate sm:block">{user.name}</span>
        <span aria-hidden className="text-[10px] text-muted">▾</span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-white/10 bg-[#0e1418]/95 p-1.5 text-sm shadow-2xl backdrop-blur-xl">
          <p className="border-b border-white/10 px-3 pb-2 pt-1.5">
            <b className="block truncate">{user.name}</b>
            <span className="block truncate text-xs text-muted">{user.email}</span>
          </p>
          <Link prefetch={false} href="/app/account" role="menuitem" onClick={() => setOpen(false)} className="mt-1 flex items-center gap-2.5 rounded-lg px-3 py-2 text-muted hover:bg-line/60 hover:text-ink">
            <Icon name="Account" /> Account
          </Link>
          <Feedback className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-muted hover:bg-line/60 hover:text-ink md:hidden [&_svg]:size-[22px]" />
          <form action={logout}>
            <button role="menuitem" className="flex w-full cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-muted hover:bg-bear/15 hover:text-bear">
              <Icon name="Sign out" /> Sign out
            </button>
          </form>
        </div>
      )}
    </div>
    </div>
  );
}

// Open tickets as a number beside Support; a red dot when the team has replied.
function SupportCount({ open, unread }: { open: number; unread: number }) {
  return (
    <>
      {!!open && <span className="rounded-full bg-amber-400/20 px-1.5 text-[10px] font-semibold text-amber-300 md:ml-auto max-md:absolute max-md:right-1 max-md:top-0.5">{open}</span>}
      {!!unread && (
        <span className="absolute left-7 top-1.5 flex size-2.5 md:left-[30px] md:top-2" aria-label={`${unread} new repl${unread === 1 ? "y" : "ies"}`}>
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-bear opacity-75" />
          <span className="relative size-2.5 rounded-full bg-bear ring-2 ring-panel" />
        </span>
      )}
    </>
  );
}

// The bell at the top right. It rings and shows a red dot when the team has replied, pops a short
// "our team replied" note once per new reply, and lists the replies when clicked.
function Bell({ support }: { support: SupportSummary | null }) {
  const [open, setOpen] = useState(false);
  const [toast, setToast] = useState<SupportSummary["latest"][number] | null>(null);
  const ref = useRef<HTMLDivElement>(null);
  const unread = support?.unread ?? 0;
  const newest = support?.latest[0];

  // A short note for each new reply, once per browser session.
  useEffect(() => {
    if (!newest) return;
    const key = `${newest.id}:${newest.at}`;
    let shown = "";
    try {
      shown = sessionStorage.getItem("ob-reply-note") ?? "";
    } catch {}
    if (shown === key) return;
    const show = setTimeout(() => {
      setToast(newest);
      try {
        sessionStorage.setItem("ob-reply-note", key);
      } catch {}
    }, 600);
    const hide = setTimeout(() => setToast(null), 12_000);
    return () => {
      clearTimeout(show);
      clearTimeout(hide);
    };
  }, [newest]);

  useEffect(() => {
    if (!open) return;
    const away = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const key = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    addEventListener("pointerdown", away);
    addEventListener("keydown", key);
    return () => {
      removeEventListener("pointerdown", away);
      removeEventListener("keydown", key);
    };
  }, [open]);

  if (!support?.tickets) return null;
  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => {
          setOpen(!open);
          setToast(null);
        }}
        aria-expanded={open} aria-haspopup="menu"
        aria-label={unread ? `${unread} new repl${unread === 1 ? "y" : "ies"} from our team` : "Notifications"}
        className={`relative grid size-8 cursor-pointer place-items-center rounded-full border bg-panel/70 backdrop-blur-xl transition hover:border-white/25 ${unread ? "border-bear/40 text-ink" : "border-white/10 text-muted"}`}
      >
        <span className={`grid place-items-center [&_svg]:size-[18px] ${unread ? "motion-safe:animate-bell" : ""}`}><Icon name="Bell" /></span>
        {!!unread && (
          <span className="absolute -right-0.5 -top-0.5 flex size-4">
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-bear opacity-70" />
            <span className="relative grid size-4 place-items-center rounded-full bg-bear text-[9px] font-bold text-white">{unread > 9 ? "9+" : unread}</span>
          </span>
        )}
      </button>

      {toast && !open && (
        <Link href={`/app/support/${toast.id}`} onClick={() => setToast(null)}
          className="absolute right-0 mt-2 block w-72 animate-pop rounded-xl border border-accent/30 bg-[#0e1418]/95 p-3 text-sm shadow-2xl backdrop-blur-xl">
          <span className="flex items-center gap-2 text-xs font-semibold text-accent">
            <span className="grid size-5 place-items-center rounded-full bg-accent text-[9px] font-bold text-page">OB</span>
            Our team replied · #OB-{toast.id}
          </span>
          {toast.text && <span className="mt-1.5 line-clamp-2 block text-muted">{toast.text}</span>}
          <span className="mt-2 block text-xs font-semibold">Click to check →</span>
        </Link>
      )}

      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-80 animate-pop overflow-hidden rounded-xl border border-white/10 bg-[#0e1418]/95 text-sm shadow-2xl backdrop-blur-xl">
          <p className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
            <b>Notifications</b>
            <span className="text-xs text-muted">{support.open} open ticket{support.open === 1 ? "" : "s"}</span>
          </p>
          {support.latest.length ? support.latest.map((r) => (
            <Link key={r.id} href={`/app/support/${r.id}`} role="menuitem" onClick={() => setOpen(false)} className="flex gap-3 border-b border-white/5 px-4 py-3 hover:bg-line/50">
              <span className="mt-1.5 size-2 shrink-0 rounded-full bg-bear" aria-hidden />
              <span className="min-w-0">
                <span className="block text-xs font-semibold">Our team replied to #OB-{r.id}</span>
                {r.text && <span className="mt-0.5 line-clamp-2 block text-muted">{r.text}</span>}
                <span className="mt-1 block text-[11px] text-accent">Click to check</span>
              </span>
            </Link>
          )) : <p className="px-4 py-5 text-center text-muted">No new replies.</p>}
          <Link href="/app/support" role="menuitem" onClick={() => setOpen(false)} className="block px-4 py-2.5 text-center text-xs text-muted hover:text-ink">All tickets →</Link>
        </div>
      )}
    </div>
  );
}

// The next page is loaded ahead only once the pointer is on its link. Loading every page of the menu on every visit
// was several server calls a page.
function MenuLink(props: React.ComponentProps<typeof Link>) {
  const [near, setNear] = useState(false);
  return <Link {...props} prefetch={near ? null : false} onMouseEnter={() => setNear(true)} />;
}

function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden>
      <path d={ICONS[name]} />
    </svg>
  );
}
