import Link from "next/link";
import { joinTelegram, logout, submitReview } from "@/app/actions";
import ActionForm from "@/components/ActionForm";
import AppBar from "@/components/AppBar";
import { requireUser } from "@/lib/auth";
import { all, get } from "@/lib/db";
import { date } from "@/lib/format";
import { getSettings, rupees } from "@/lib/settings";
import { SOCIAL } from "@/content/site";
import { telegramReady } from "@/lib/telegram";

export const metadata = { title: "Account | OrderBlocks" };

const STATUS: Record<string, [string, string]> = {
  pending: ["Being checked", "bg-amber-400/15 text-amber-300"],
  approved: ["Approved", "bg-bull/15 text-bull"],
  rejected: ["Rejected", "bg-bear/15 text-bear"],
};
const PLAN: Record<string, string> = { free: "Free", pro: "Pro", plus: "Pro + Telegram" };
const planOf = (id: string | null) => (id === "trial" ? "Starter" : id?.startsWith("plus") ? "Pro + Telegram" : "Pro");

function Icon({ d, className = "" }: { d: string; className?: string }) {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      <path d={d} />
    </svg>
  );
}
const ICON = {
  user: "M20 21a8 8 0 10-16 0M12 13a5 5 0 100-10 5 5 0 000 10z",
  mail: "M4 5h16v14H4zM4 6l8 7 8-7",
  card: "M3 6h18v12H3zM3 10h18M7 15h4",
  calendar: "M4 5h16v16H4zM4 10h16M9 3v4M15 3v4",
  send: "M21 4L3 11l6 2 2 6 3-4 5 4 2-15zM9 13l9-6",
  star: "M12 3l2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z",
  shield: "M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z",
  check: "M5 12.5l4.5 4.5L19 7.5",
  arrow: "M5 12h14M13 6l6 6-6 6",
};

function Section({ icon, title, hint, children }: { icon: string; title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-5 backdrop-blur">
      <div className="mb-4 flex items-start gap-3">
        <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-accent/12 text-accent"><Icon d={icon} /></span>
        <div>
          <h2 className="text-sm font-bold">{title}</h2>
          {hint && <p className="text-xs text-muted">{hint}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

export default async function Page() {
  const user = await requireUser("/app/account");
  const payments = await all<{ id: number; amount: number; days: number; plan: string | null; status: string; created_at: number }>(
    "SELECT id, amount, days, plan, status, created_at FROM payments WHERE user_id = ? AND status != 'created' ORDER BY id DESC LIMIT 3", user.id,
  );
  const review = await get<{ text: string; approved: number }>("SELECT text, approved FROM reviews WHERE user_id = ?", user.id);
  const now = new Date().getTime();
  const current = user.plus_until > now ? "plus" : user.paid_until > now ? "pro" : "free";
  const until = current === "plus" ? user.plus_until : current === "pro" ? user.paid_until : 0;
  const initials = (user.name || user.email).split(/\s+/).filter(Boolean).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const canJoin = telegramReady() && !!(await getSettings()).tgPaid && (current === "plus" || user.role === "admin");

  return (
    <>
      <AppBar user={user} />
      <div className="pb-20 md:pb-0 md:pl-[64px]">
        <header className="flex items-baseline gap-4 border-b border-white/10 px-4 py-2.5 min-h-12 pr-16 sm:pr-72">
          <h1 className="font-display text-lg font-bold">Account</h1>
          <span className="text-sm text-muted">Your details, plan and Telegram access.</span>
        </header>
        <main className="mx-auto max-w-5xl space-y-5 p-4 md:py-8">
          {/* Profile header */}
          <div className="flex flex-col gap-4 rounded-3xl border border-white/10 bg-linear-to-br from-accent/[0.08] via-white/[0.03] to-violet-400/[0.06] p-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex min-w-0 items-center gap-4">
              <div className="grid size-14 shrink-0 place-items-center rounded-2xl bg-accent text-lg font-black text-[#0e1200] shadow-[0_10px_30px_-10px_var(--accent)]">{initials}</div>
              <div className="min-w-0">
                <p className="truncate text-lg font-bold">{user.name}</p>
                <p className="truncate text-sm text-muted">{user.email}</p>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  <span className={`rounded-md px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider ${current === "free" ? "bg-white/10 text-ink" : "bg-accent/15 text-accent"}`}>{PLAN[current]}</span>
                  {user.role === "admin" && <span className="rounded-md bg-violet-400/15 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-violet-300">Admin</span>}
                  <span className="rounded-md bg-white/[0.06] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-muted">Member since {date(user.created_at)}</span>
                </div>
              </div>
            </div>
            <Link href="/checkout" className="btn inline-flex items-center gap-1.5 self-start px-4 py-2 text-xs sm:self-center">
              {current === "free" ? "Upgrade plan" : "Add more time"} <Icon d={ICON.arrow} className="size-3.5" />
            </Link>
          </div>

          <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px]">
            <div className="space-y-5">
              <Section icon={ICON.user} title="Account details" hint="What we have on file for you.">
                <dl className="grid gap-3 sm:grid-cols-2">
                  {[
                    [ICON.user, "Name", user.name],
                    [ICON.mail, "Email", user.email],
                    [ICON.card, "Plan", PLAN[current]],
                    [ICON.calendar, current === "free" ? "Member since" : "Plan ends", date(until || user.created_at)],
                  ].map(([icon, label, value]) => (
                    <div key={label} className="flex items-start gap-2.5 rounded-xl border border-white/[0.06] bg-black/20 p-3">
                      <Icon d={icon} className="mt-0.5 shrink-0 text-muted" />
                      <div className="min-w-0">
                        <dt className="text-[10px] font-bold uppercase tracking-wider text-muted">{label}</dt>
                        <dd className="truncate text-sm font-semibold">{value}</dd>
                      </div>
                    </div>
                  ))}
                </dl>
              </Section>

              <Section icon={ICON.send} title="Telegram" hint="Zone alerts in a private members' group. Facts only, never buy or sell calls.">
                {canJoin ? (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm text-muted">Your link works once, for one hour.</p>
                    <form action={joinTelegram}><button className="btn px-4 py-2 text-xs">Join the members&apos; group</button></form>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-violet-400/20 bg-violet-400/[0.06] p-3">
                    <p className="text-sm">The members&apos; group comes with <b>Pro + Telegram</b>.</p>
                    <Link href="/checkout?plan=plus" className="rounded-xl border border-violet-400/40 px-3 py-1.5 text-xs font-bold text-violet-200 hover:bg-violet-400/10">See Pro + Telegram</Link>
                  </div>
                )}
                {SOCIAL.telegram && (
                  <a href={SOCIAL.telegram} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-accent hover:underline">
                    Free channel: a summary after the open and the close <Icon d={ICON.arrow} className="size-3.5" />
                  </a>
                )}
              </Section>

              <Section icon={ICON.star} title="Your review" hint="If we publish it, it appears on the site with your name.">
                {review && (
                  <p className={`mb-3 inline-block rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${review.approved ? "bg-bull/15 text-bull" : "bg-amber-400/15 text-amber-300"}`}>
                    {review.approved ? "Published" : "Waiting to be read"}
                  </p>
                )}
                <ActionForm action={submitReview} button={review ? "Update review" : "Send review"}>
                  <label><span className="sr-only">Review</span>
                    <textarea name="review" rows={4} required minLength={10} maxLength={600} defaultValue={review?.text} placeholder="What has OrderBlocks changed in how you trade?" className="field" />
                  </label>
                </ActionForm>
              </Section>
            </div>

            <div className="space-y-5">
              <Section icon={ICON.card} title="Plan & billing">
                <div className={`rounded-xl border p-3 ${current === "free" ? "border-white/10 bg-black/20" : "border-accent/25 bg-accent/[0.06]"}`}>
                  <div className="text-[10px] font-bold uppercase tracking-wider text-muted">Current plan</div>
                  <div className={`text-base font-extrabold ${current === "free" ? "" : "text-accent"}`}>{PLAN[current]}</div>
                  {until > 0 && <div className="text-xs text-muted">Until {date(until)}</div>}
                </div>
                {payments.length > 0 && (
                  <ul className="mt-3 divide-y divide-white/[0.06] text-xs">
                    {payments.map((p) => {
                      const [label, tone] = STATUS[p.status] ?? [p.status, "bg-white/10 text-ink"];
                      return (
                        <li key={p.id} className="flex items-center justify-between gap-2 py-2">
                          <span><b className="font-mono">{rupees(p.amount)}</b> <span className="text-muted">{planOf(p.plan)} · {date(p.created_at)}</span></span>
                          <span className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${tone}`}>{label}</span>
                        </li>
                      );
                    })}
                  </ul>
                )}
                <Link href="/checkout" className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-xl bg-white/90 py-2 text-xs font-bold text-black hover:bg-white">
                  {current === "free" ? "Upgrade plan" : "Manage billing"} <Icon d={ICON.arrow} className="size-3.5" />
                </Link>
              </Section>

              <Section icon={ICON.shield} title="Security">
                <ul className="space-y-2 text-xs text-muted">
                  {["Passwords are handled by Supabase Auth and stored hashed, never in plain text.", "Your journal and checklists are saved to your account and sync across devices.", "We never place orders or ask for broker logins."].map((t) => (
                    <li key={t} className="flex gap-2"><Icon d={ICON.check} className="mt-0.5 size-3.5 shrink-0 text-bull" />{t}</li>
                  ))}
                </ul>
                <form action={logout}>
                  <button className="mt-4 flex w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-bear/40 py-2 text-xs font-bold text-bear hover:bg-bear/10">Sign out of this device</button>
                </form>
              </Section>
            </div>
          </div>
        </main>
      </div>
    </>
  );
}
