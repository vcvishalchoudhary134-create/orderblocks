"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { logout } from "@/app/actions";
import type { User } from "@/lib/auth";
import CloudSync from "./CloudSync";
import Feedback from "./Feedback";
import { LogoMark } from "./LogoMark";

const ICONS = {
  Home: "M4 11l8-7 8 7v9h-5v-6H9v6H4z",
  Scanner: "M4 19V9M9 19V5M14 19v-7M19 19V8",
  Journal: "M6 3h11a2 2 0 0 1 2 2v16H8a2 2 0 0 1-2-2zM10 8h5M10 12h5",
  Guides: "M12 6c-2-2-5-2-8-1v13c3-1 6-1 8 1 2-2 5-2 8-1V5c-3-1-6-1-8 1zm0 0v13",
  Tools: "M4 8h16v11H4zM9 8V5h6v3M4 13h16",
  Premium: "M4 18h16M4 15L3 7l5 4 4-6 4 6 5-4-1 8z",
  Account: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6",
  Admin: "M12 3l8 3v6c0 5-3 8-8 9-5-1-8-4-8-9V6zM9 12l2 2 4-4",
  "Sign out": "M10 4H5v16h5M14 8l4 4-4 4M18 12H9",
};

const item =
  "relative flex w-full cursor-pointer items-center gap-3.5 rounded-lg text-muted transition-colors hover:bg-line/70 hover:text-ink " +
  "aria-[current]:bg-accent/15 aria-[current]:text-accent max-md:flex-col max-md:gap-0.5 max-md:py-1.5 max-md:text-[10px] md:h-11 md:px-[13px]";
const label = "whitespace-nowrap md:opacity-0 md:transition-opacity md:group-hover:opacity-100 md:group-has-[:focus-visible]:opacity-100";

// A slim rail that opens on hover or keyboard focus. On phones, a bar along the bottom.
// With children (a page's own menu), the rail stays open and the menu sits under the main links, as one sidebar.
export default function AppBar({ user, children }: { user: User; children?: React.ReactNode }) {
  const path = usePathname();
  const wide = !!children;
  const text = wide ? "whitespace-nowrap" : label;
  const links: [keyof typeof ICONS, string][] = [
    ["Home", "/app/home"],
    ["Scanner", "/app"],
    ["Journal", "/app/journal"],
    ["Tools", "/app/toolkit"],
    ["Guides", "/app/guides"],
    ["Premium", "/checkout"],
    ["Account", "/app/account"],
  ];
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
            <Link href={href} aria-current={path === href || (href !== "/app" && path.startsWith(`${href}/`)) || (href === "/app/guides" && path === "/app/growth") ? "page" : undefined} className={`${item} ${name === "Premium" ? "max-md:hidden" : ""} shrink-0`}>
              <Icon name={name} /><span className={text}>{name}</span>
              
            </Link>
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
    <UserMenu user={user} />
    </>
  );
}

// The signed-in user at the top right of every app page: name, plan and sign out.
function UserMenu({ user }: { user: User }) {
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
  return (
    <div ref={ref} className="fixed right-3 top-2 z-40">
      <button
        onClick={() => setOpen(!open)} aria-expanded={open} aria-haspopup="menu" aria-label={`Account menu for ${user.name}`}
        className="flex cursor-pointer items-center gap-2 rounded-full border border-white/10 bg-panel/70 py-1 pl-1 pr-3 text-sm backdrop-blur-xl transition hover:border-white/25"
      >
        <span aria-hidden className="grid size-7 place-items-center rounded-full bg-accent text-xs font-bold text-page">{user.name[0].toUpperCase()}</span>
        <span className="hidden max-w-32 truncate sm:block">{user.name}</span>
        <span aria-hidden className="text-[10px] text-muted">▾</span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 mt-2 w-56 overflow-hidden rounded-xl border border-white/10 bg-[#0e1418]/95 p-1.5 text-sm shadow-2xl backdrop-blur-xl">
          <p className="border-b border-white/10 px-3 pb-2 pt-1.5">
            <b className="block truncate">{user.name}</b>
            <span className="block truncate text-xs text-muted">{user.email}</span>
          </p>
          <Link href="/app/account" role="menuitem" onClick={() => setOpen(false)} className="mt-1 flex items-center gap-2.5 rounded-lg px-3 py-2 text-muted hover:bg-line/60 hover:text-ink">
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
  );
}

function Icon({ name }: { name: keyof typeof ICONS }) {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className="shrink-0" aria-hidden>
      <path d={ICONS[name]} />
    </svg>
  );
}
