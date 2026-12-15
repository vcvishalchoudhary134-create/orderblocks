import Link from "next/link";
import { POSTS } from "@/content/posts";
import Logo from "./Logo";
import SignedIn from "./SignedIn";

type Item = { label: string; href: string; text: string; icon: string };

const BOOK = "M12 6c-2-2-5-2-8-1v13c3-1 6-1 8 1 2-2 5-2 8-1V5c-3-1-6-1-8 1zm0 0v13";

const MENUS: { label: string; wide?: boolean; items: Item[] }[] = [
  {
    label: "Features",
    items: [
      { label: "Live scanner", href: "/scanner", text: "All 218 F&O stocks on one screen", icon: "M4 19V9M9 19V5M14 19v-7M19 19V8" },
      { label: "Order block charts", href: "/order-block-charts", text: "Demand and supply zones drawn on every chart", icon: "M4 19h16M7 15V9m5 6V5m5 10v-4" },
      { label: "Strength board", href: "/strength-board", text: "The 20 strongest stocks on each side", icon: "M4 6h16M4 12h10M4 18h6" },
      { label: "Market map", href: "/market-map", text: "Every stock's path since the open", icon: "M3 17l5-6 4 3 8-9" },
      { label: "How a zone is found", href: "/how-it-works", text: "The rule behind every zone", icon: "M12 3v18M5 8l7-5 7 5" },
      { label: "Trading journal", href: "/trading-journal", text: "Your trades and a profit calendar", icon: "M6 3h11a2 2 0 0 1 2 2v16H8a2 2 0 0 1-2-2zM10 8h5M10 12h5" },
    ],
  },
  {
    label: "Learn",
    wide: true,
    items: [
      ...POSTS.map((p) => ({ label: p.title, href: `/blog/${p.slug}`, text: p.topic, icon: BOOK })),
      { label: "All guides", href: "/blog", text: "Short lessons, one idea each", icon: "M4 5h16M4 12h16M4 19h10" },
      { label: "Blog", href: "/articles", text: "Longer articles and deep dives", icon: "M5 4h14v16H5zM8 8h8M8 12h8M8 16h5" },
    ],
  },
  {
    label: "Company",
    items: [
      { label: "About", href: "/about", text: "Why we built it and how it works", icon: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6" },
      { label: "Updates", href: "/updates", text: "What has changed", icon: "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z" },
      { label: "Reviews", href: "/testimonials", text: "What users say", icon: "M12 3l3 6 6 1-4.5 4.5L18 21l-6-3-6 3 1.5-6.5L3 10l6-1z" },
      { label: "Disclosures", href: "/disclosures", text: "How the numbers are made", icon: "M12 3l8 3v6c0 5-3 8-8 9-5-1-8-4-8-9V6z" },
      { label: "Terms and privacy", href: "/terms", text: "The rules and your data", icon: "M6 3h9l4 4v14H6zM9 12h6M9 16h6" },
    ],
  },
];
const LINKS = [["Pricing", "/pricing"], ["Scanner", "/scanner"], ["Guides", "/blog"], ["Blog", "/articles"]];

// The main pages, always visible in a second row so nobody has to open a menu to find them.
const QUICK = [
  ["Live scanner", "/scanner"],
  ["Order block charts", "/order-block-charts"],
  ["Strength board", "/strength-board"],
  ["Market map", "/market-map"],
  ["How a zone is found", "/how-it-works"],
  ["Trading journal", "/trading-journal"],
  ["What is an order block?", "/blog/what-is-an-order-block"],
  ["All guides", "/blog"],
  ["Blog", "/articles"],
  ["Pricing", "/pricing"],
  ["Reviews", "/testimonials"],
  ["Updates", "/updates"],
  ["About", "/about"],
];

// Menus open on hover and on keyboard focus, so they need no JavaScript.
// Signed in: a Dashboard button instead of "Log in" and "Sign up".
export default function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-white/10 bg-black/40 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-[1560px] items-center gap-8 px-4">
        <Link prefetch={false} href="/" className="shrink-0"><Logo /></Link>
        <nav aria-label="Main" className="hidden items-center gap-1 text-sm lg:flex">
          {MENUS.map((menu) => (
            <div key={menu.label} className="group relative">
              <button className="flex cursor-pointer items-center gap-1 rounded-md px-3 py-2 font-medium text-ink/85 transition-colors group-hover:text-ink group-focus-within:text-ink">
                {menu.label}
                <svg width="10" height="10" viewBox="0 0 10 10" aria-hidden className="transition-transform group-hover:rotate-180"><path d="M2 3.5l3 3 3-3" fill="none" stroke="currentColor" strokeWidth="1.5" /></svg>
              </button>
              <div className="invisible absolute left-0 top-full pt-2 opacity-0 transition-all duration-150 group-hover:visible group-hover:opacity-100 group-focus-within:visible group-focus-within:opacity-100">
                <ul className={`grid rounded-xl border border-white/10 bg-[#0e1418] p-2 shadow-[0_30px_80px_-20px_black] ${menu.wide ? "w-[680px] grid-cols-2" : "w-[340px]"}`}>
                  {menu.items.map((item) => (
                    <li key={item.href}>
                      <Link prefetch={false} href={item.href} className="flex gap-3 rounded-lg p-3 transition-colors hover:bg-white/[0.06]">
                        <Icon d={item.icon} />
                        <span>
                          <span className="block font-medium text-ink">{item.label}</span>
                          <span className="block text-muted">{item.text}</span>
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
          {LINKS.map(([label, href]) => (
            <Link prefetch={false} key={href} href={href} className="rounded-md px-3 py-2 font-medium text-ink/85 transition-colors hover:text-ink">{label}</Link>
          ))}
        </nav>
        <span className="ml-auto flex items-center gap-4">
          <SignedIn
            otherwise={<>
              <Link prefetch={false} href="/login" className="btn-ghost hidden px-5 py-2 text-sm sm:inline-flex">Log in</Link>
              <Link prefetch={false} href="/register" className="btn px-5 py-2 text-sm">Sign up</Link>
            </>}
          >
            <Link prefetch={false} href="/app/home" className="btn px-5 py-2 text-sm">Dashboard</Link>
          </SignedIn>
          <details className="group relative lg:hidden">
            <summary aria-label="Menu" className="grid size-9 cursor-pointer list-none place-items-center rounded-md border border-line">
              <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden><path d="M3 5h12M3 9h12M3 13h12" stroke="currentColor" strokeWidth="1.6" /></svg>
            </summary>
            <nav aria-label="Menu" className="absolute right-0 top-12 w-[min(320px,90vw)] rounded-xl border border-white/10 bg-[#0e1418] p-3 shadow-[0_30px_80px_-20px_black]">
              {MENUS.map((menu) => (
                <div key={menu.label} className="mb-2">
                  <p className="px-2 py-1 text-xs uppercase tracking-wider text-muted">{menu.label}</p>
                  {menu.items.map((item) => <Link prefetch={false} key={item.href} href={item.href} className="block rounded-md px-2 py-2 hover:bg-line/50">{item.label}</Link>)}
                </div>
              ))}
              <div className="border-t border-line pt-2">
                {LINKS.map(([label, href]) => <Link prefetch={false} key={href} href={href} className="block rounded-md px-2 py-2 hover:bg-line/50">{label}</Link>)}
                <SignedIn otherwise={<Link prefetch={false} href="/login" className="block rounded-md px-2 py-2 hover:bg-line/50">Sign in</Link>}>
                  <Link prefetch={false} href="/app/home" className="block rounded-md px-2 py-2 hover:bg-line/50">Dashboard</Link>
                </SignedIn>
              </div>
            </nav>
          </details>
        </span>
      </div>
      <nav aria-label="Main pages" className="border-t border-white/10">
        <ul className="mx-auto flex max-w-[1560px] items-center gap-1 overflow-x-auto px-4 text-[13px] [scrollbar-width:none]">
          {QUICK.map(([label, href]) => (
            <li key={href} className="shrink-0">
              <Link prefetch={false} href={href} className="block whitespace-nowrap rounded-md px-3 py-2 text-ink/75 transition-colors hover:bg-white/5 hover:text-accent">{label}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </header>
  );
}

function Icon({ d }: { d: string }) {
  return (
    <span aria-hidden className="grid size-9 shrink-0 place-items-center rounded-lg bg-accent/15 text-accent">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={d} /></svg>
    </span>
  );
}
