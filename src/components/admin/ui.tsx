import Link from "next/link";
import { PER_PAGE, RANGES } from "@/lib/admin-data";

// Small building blocks shared by the admin pages.

export type Search = Record<string, string | string[] | undefined>;
export const param = (s: Search, key: string) => String(s[key] ?? "").trim();

const IST = { timeZone: "Asia/Kolkata" } as const;
export const when = (ms: number) =>
  ms ? new Date(ms).toLocaleString("en-IN", { ...IST, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }) : "-";
export const day = (ms: number) => new Date(ms).toLocaleDateString("en-IN", { ...IST, day: "numeric", month: "short" });

// "4 min ago", "3 h ago", "2 d ago"
export function ago(ms: number) {
  if (!ms) return "never";
  const s = (Date.now() - ms) / 1000;
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
}

// Seen in the last 10 minutes: the site notes a visit at most that often.
export const isOnline = (lastSeen: number) => Date.now() - lastSeen < 600_000;
// Whether a plan end time is still ahead.
export const ahead = (ms: number) => ms > Date.now();

export const inr = (n: number) => `₹${Math.round(n).toLocaleString("en-IN")}`;

// The page title with a short line under it.
export function Head({ title, text, children }: { title: string; text?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold">{title}</h1>
        {text && <p className="mt-1 text-sm text-muted">{text}</p>}
      </div>
      {children}
    </div>
  );
}

export function Kpis({ items }: { items: [label: string, value: string | number, note?: string, tone?: "good" | "bad" | "warn"][] }) {
  const tones = { good: "text-bull", bad: "text-bear", warn: "text-amber-300" };
  return (
    <dl className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
      {items.map(([label, value, note, tone]) => (
        <div key={label} className="panel p-4">
          <dt className="text-xs uppercase tracking-wider text-muted">{label}</dt>
          <dd className={`mt-1 text-2xl font-semibold ${tone ? tones[tone] : ""}`}>{value}</dd>
          {note && <p className="mt-0.5 text-xs text-muted">{note}</p>}
        </div>
      ))}
    </dl>
  );
}

export function Block({ title, action, children }: { title: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="panel mt-6 p-4 md:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Table({ head, children, empty }: { head: string[]; children: React.ReactNode; empty?: string | false }) {
  if (empty) return <p className="text-sm text-muted">{empty}</p>;
  return (
    <div className="-mx-1 overflow-x-auto">
      <table className="w-full min-w-[720px] text-left text-sm">
        <thead className="text-xs uppercase tracking-wider text-muted"><tr>{head.map((h) => <th key={h} className="px-1 pb-2 font-normal">{h}</th>)}</tr></thead>
        <tbody className="[&_td]:px-1 [&_td]:py-2 [&_tr]:border-t [&_tr]:border-line [&_tr]:align-top">{children}</tbody>
      </table>
    </div>
  );
}

const TONE: Record<string, string> = {
  paid: "bg-bull/15 text-bull", approved: "bg-bull/15 text-bull", good: "bg-bull/15 text-bull",
  failed: "bg-bear/15 text-bear", rejected: "bg-bear/15 text-bear", bad: "bg-bear/15 text-bear",
  left: "bg-amber-400/15 text-amber-300", "to check": "bg-amber-400/15 text-amber-300", warn: "bg-amber-400/15 text-amber-300",
};
export function Chip({ children, tone }: { children: React.ReactNode; tone?: string }) {
  return <span className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-xs ${TONE[tone ?? String(children)] ?? "bg-white/5 text-muted"}`}>{children}</span>;
}

// Links that change one search parameter and keep the others; page goes back to 1.
export function Filter({ base, search, name, options, label }: { base: string; search: Search; name: string; options: readonly (readonly [string | number, string])[]; label?: string }) {
  const current = param(search, name);
  return (
    <div className="flex flex-wrap items-center gap-1.5 text-sm">
      {label && <span className="mr-1 text-xs uppercase tracking-wider text-muted">{label}</span>}
      {options.map(([value, text], i) => {
        const on = current === String(value) || (!current && i === 0);
        return (
          <Link prefetch={false} key={String(value)} href={hrefWith(base, search, { [name]: String(value), page: "" })} aria-current={on ? "true" : undefined}
            className={`rounded-full border px-3 py-1 transition-colors ${on ? "border-accent bg-accent/15 text-accent" : "border-line text-muted hover:text-ink"}`}>
            {text}
          </Link>
        );
      })}
    </div>
  );
}

export const Range = ({ base, search, fallback = 30 }: { base: string; search: Search; fallback?: number }) => (
  <Filter base={base} search={{ days: String(fallback), ...search }} name="days" options={RANGES} />
);

export function hrefWith(base: string, search: Search, change: Record<string, string>) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries({ ...search, ...change })) if (v !== undefined && v !== "") p.set(k, String(v));
  const q = p.toString();
  return q ? `${base}?${q}` : base;
}

// Prev / next and a 25 · 50 · 100 rows choice. pageKey and perKey let one page hold two lists.
export function Pager({ base, search, page, pages, total, per, pageKey = "page", perKey = "per" }: {
  base: string; search: Search; page: number; pages: number; total: number; per: number; pageKey?: string; perKey?: string;
}) {
  const btn = "rounded-full border border-line px-3 py-1 text-sm";
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 text-sm text-muted">
      <span>{total.toLocaleString("en-IN")} in all · page {Math.min(page, pages)} of {pages}</span>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs">Rows</span>
        {PER_PAGE.map((n) => (
          <Link prefetch={false} key={n} href={hrefWith(base, search, { [perKey]: n === 25 ? "" : String(n), [pageKey]: "" })} aria-current={n === per ? "true" : undefined}
            className={`rounded-full px-2 py-0.5 text-xs ${n === per ? "bg-accent/15 text-accent" : "hover:text-ink"}`}>{n}</Link>
        ))}
        {page > 1 ? <Link prefetch={false} className={`${btn} hover:text-ink`} href={hrefWith(base, search, { [pageKey]: String(Math.min(page, pages) - 1) })}>← Prev</Link> : <span className={`${btn} opacity-40`}>← Prev</span>}
        {page < pages ? <Link prefetch={false} className={`${btn} hover:text-ink`} href={hrefWith(base, search, { [pageKey]: String(page + 1) })}>Next →</Link> : <span className={`${btn} opacity-40`}>Next →</span>}
      </div>
    </div>
  );
}

export function SearchBox({ search, placeholder, keep }: { search: Search; placeholder: string; keep: string[] }) {
  return (
    <form className="flex max-w-sm gap-2">
      {keep.map((k) => param(search, k) && <input key={k} type="hidden" name={k} value={param(search, k)} />)}
      <input name="q" defaultValue={param(search, "q")} placeholder={placeholder} aria-label={placeholder} className="field mt-0" />
      <button className="btn-quiet">Find</button>
    </form>
  );
}

// A simple bar per row: label, bar, value.
export function Bars({ rows }: { rows: { label: string; value: number; text: string }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  if (!rows.length) return <p className="text-sm text-muted">Nothing yet.</p>;
  return (
    <ul className="space-y-2 text-sm">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[110px_1fr_auto] items-center gap-3">
          <span className="truncate text-muted">{r.label}</span>
          <span className="h-2.5 rounded-full bg-white/5"><span className="block h-full rounded-full bg-accent" style={{ width: `${(r.value / max) * 100}%` }} /></span>
          <span className="font-mono">{r.text}</span>
        </li>
      ))}
    </ul>
  );
}

// Columns per day, for money over time.
export function DayChart({ points, label }: { points: { day: number; value: number; title: string }[]; label: string }) {
  const max = Math.max(1, ...points.map((p) => p.value));
  if (!points.some((p) => p.value)) return <p className="text-sm text-muted">No {label} in this range yet.</p>;
  return (
    <div role="img" aria-label={`${label} per day`}>
      <div className="flex h-40 items-end gap-[3px]">
        {points.map((p) => (
          <div key={p.day} title={p.title} className="group relative flex h-full flex-1 items-end">
            <div className="w-full rounded-t bg-accent/80 transition-colors group-hover:bg-accent" style={{ height: `${Math.max(p.value ? 3 : 0, (p.value / max) * 100)}%` }} />
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[11px] text-muted"><span>{day(points[0].day)}</span><span>{day(points[points.length - 1].day)}</span></div>
    </div>
  );
}
