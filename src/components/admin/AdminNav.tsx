"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// The admin sections, in the admin sidebar.
const SECTIONS = [
  ["Overview", "/admin"],
  ["Revenue", "/admin/revenue"],
  ["Checkouts", "/admin/checkouts"],
  ["Users", "/admin/users"],
  ["Activity", "/admin/activity"],
  ["Feedback", "/admin/feedback"],
  ["Health", "/admin/health"],
  ["Settings", "/admin/settings"],
] as const;

type Badges = Partial<Record<(typeof SECTIONS)[number][0], number>>;

// Health errors are a red circle that pulses; everything else waiting is a quiet amber count.
function Badge({ name, n }: { name: string; n?: number }) {
  if (!n) return null;
  if (name === "Health") {
    return (
      <span className="relative grid size-5 place-items-center" title={`${n} error${n === 1 ? "" : "s"} in the last 7 days`}>
        <span aria-hidden className="absolute inset-0 animate-ping rounded-full bg-bear/50" />
        <span className="relative grid size-5 place-items-center rounded-full bg-bear text-[10px] font-bold text-white">{n > 99 ? "99+" : n}</span>
      </span>
    );
  }
  return <span className="rounded-full bg-amber-400/20 px-1.5 text-xs text-amber-300">{n}</span>;
}

export default function AdminNav({ badges = {} }: { badges?: Badges }) {
  const path = usePathname();
  return (
    <div className="space-y-0.5">
      {SECTIONS.map(([name, href]) => {
        const on = href === "/admin" ? path === href : path.startsWith(href);
        return (
          <Link prefetch={false} key={href} href={href} aria-current={on ? "page" : undefined}
            className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-muted transition-colors hover:bg-line/70 hover:text-ink aria-[current]:bg-accent/15 aria-[current]:text-accent">
            {name}
            <Badge name={name} n={badges[name]} />
          </Link>
        );
      })}
    </div>
  );
}

// On phones the sidebar is a bottom bar, so the sections scroll across the top instead.
export function AdminTabs({ badges = {} }: { badges?: Badges }) {
  const path = usePathname();
  return (
    <nav aria-label="Admin sections" className="-mx-4 mb-4 flex gap-1.5 overflow-x-auto px-4 pb-1 md:hidden">
      {SECTIONS.map(([name, href]) => {
        const on = href === "/admin" ? path === href : path.startsWith(href);
        return (
          <Link prefetch={false} key={href} href={href} className={`flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1 text-sm ${on ? "border-accent bg-accent/15 text-accent" : "border-line text-muted"}`}>{name}<Badge name={name} n={badges[name]} /></Link>
        );
      })}
    </nav>
  );
}
