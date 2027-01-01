import Link from "next/link";
import { notFound } from "next/navigation";
import { changeUser } from "@/app/actions";
import { ago, ahead, Block, Chip, Head, inr, isOnline, Kpis, Pager, param, Table, when, type Search } from "@/components/admin/ui";
import { onboardingOf, planOf } from "@/components/admin/user-bits";
import { PLAN_STEP } from "@/lib/onboarding";
import { outcome, pagesFor, paging, USER_PAYMENTS, userDetail } from "@/lib/admin-data";
import UserActions from "@/components/admin/UserActions";
import ViewAsButton from "@/components/admin/ViewAsButton";
import { requireAdmin } from "@/lib/auth";
import { eventCounts, eventsPage } from "@/lib/events";
import { EVENT_NAMES } from "../../activity/names";

export const dynamic = "force-dynamic";

// Labels for the welcome answers.
const ANSWERS: Record<string, string> = { experience: "Experience", markets: "Trades", style: "Style", goals: "Wants", watch: "Watching", alerts: "Alerts", plan: "Chose" };

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Search> }) {
  await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id < 1) notFound();
  const s = await searchParams;
  const { page, per, offset } = paging(param(s, "page"), param(s, "per"));
  const [d, timeline, counts] = await Promise.all([userDetail(id), eventsPage({ userId: id, per, offset }), eventCounts({ userId: id })]);
  if (!d) notFound();
  const { user: u, pays, payCount, watch, store, notes, review } = d;
  const events = timeline.rows;
  const lastPage = page >= pagesFor(timeline.total, per);
  // Before the payment the answers are only a draft; shown once all questions are answered.
  const draft = !u.onboarding && u.draft && (u.draft_step ?? 0) >= PLAN_STEP ? (JSON.parse(u.draft) as { answers: Record<string, string | string[]> }).answers : null;
  const answers = u.onboarding ? (JSON.parse(u.onboarding) as Record<string, string | string[]>) : draft;
  const logins = counts.login ?? 0;
  return (
    <>
      <p className="mb-2 text-sm"><Link prefetch={false} href="/admin/users" className="text-muted hover:text-ink">← Users</Link></p>
      <Head title={u.name} text={`${u.email} · account #${u.id}${u.role === "admin" ? " · admin" : ""}${u.blocked ? " · blocked" : ""}`} />
      <Kpis items={[
        ["Paid in all", inr(u.paid_total), `${u.payments} live payments`, u.paid_total ? "good" : undefined],
        ["Last seen", isOnline(u.last_seen) ? "online" : ago(u.last_seen), u.last_seen ? when(u.last_seen) : ""],
        ["Joined", when(u.created_at).split(",")[0], ago(u.created_at)],
        ["Logins", logins, "recorded"],
        ["Watchlist", watch.length, "stocks"],
        ["Telegram", u.telegram_id ? "linked" : "no"],
      ]} />
      <div className="grid gap-x-6 xl:grid-cols-2">
        <Block title="Plan and access">
          <div className="flex flex-wrap items-center gap-2 text-sm">{planOf(u)} {onboardingOf(u)}{!u.blocked && <span className="ml-auto"><ViewAsButton id={u.id} name={u.name} label="Log in as this user" /></span>}</div>
          <div className="mt-4"><UserActions planOnly user={{ id: u.id, name: u.name, email: u.email, paid_until: u.paid_until, plus_until: u.plus_until, full_until: u.full_until, paid: u.payments > 0, admin: u.role === "admin" }} /></div>
          <form action={changeUser} className="mt-2 flex flex-wrap gap-2 text-sm">
            <input type="hidden" name="id" value={u.id} />
            <button name="change" value="month" className="btn-quiet">Add 30 days</button>
            <button name="change" value="year" className="btn-quiet">Add 365 days</button>
            <button name="change" value="plus" className="btn-quiet">Add 30 days + Telegram</button>
            {(ahead(u.paid_until) || ahead(u.plus_until)) && <button name="change" value="end" className="btn-quiet">End plan</button>}
            <button name="change" value={u.blocked ? "unblock" : "block"} className="btn-quiet text-bear">{u.blocked ? "Unblock" : "Block"}</button>
          </form>
          <p className="mt-2 text-xs text-muted">Every change here is written to the activity log with your email.</p>
        </Block>
        <Block title="Welcome answers">
          {answers ? (
            <dl className="grid grid-cols-[110px_1fr] gap-x-3 gap-y-1.5 text-sm">
              {Object.entries(ANSWERS).map(([k, label]) => (
                <div key={k} className="contents"><dt className="text-muted">{label}</dt><dd>{[answers[k]].flat().filter(Boolean).join(", ") || "-"}</dd></div>
              ))}
            </dl>
          ) : <p className="text-sm text-muted">Not finished yet{u.draft_step !== null ? `: stopped on step ${u.draft_step + 1}` : ""}.</p>}
        </Block>
      </div>
      <Block title={`Payments (${payCount})`} action={payCount > USER_PAYMENTS && <Link prefetch={false} href={`/admin/revenue?days=0&mode=all&q=${encodeURIComponent(u.email)}`} className="text-sm text-accent">All {payCount} →</Link>}>
        <Table head={["When", "Plan", "Amount", "How", "Reference", "Result"]} empty={!pays.length && "No payments or checkouts yet."}>
          {pays.map((p) => (
            <tr key={p.id}>
              <td className="whitespace-nowrap">{when(p.created_at)}</td>
              <td>{p.plan ?? "-"} · {p.days} days</td>
              <td className="font-mono">{inr(p.amount)}</td>
              <td>{p.provider === "razorpay" ? "Razorpay" : "UPI"}{p.mode === "test" && <> <Chip tone="warn">TEST</Chip></>}</td>
              <td className="break-all font-mono text-xs">{p.payment_id ?? p.reference}{p.note && <span className="block font-sans text-bear">{p.note}</span>}</td>
              <td><Chip>{outcome(p)}</Chip></td>
            </tr>
          ))}
        </Table>
      </Block>
      <Block title={`Timeline (${timeline.total})`}>
        <ol className="space-y-2 border-l border-line pl-4 text-sm">
          {events.map((e) => (
            <li key={e.id} className="relative">
              <span aria-hidden className={`absolute -left-[21px] top-1.5 size-2 rounded-full ${e.kind === "payment_ok" ? "bg-bull" : e.kind === "payment_failed" ? "bg-bear" : e.kind === "admin" ? "bg-amber-300" : "bg-white/30"}`} />
              <span className="text-muted">{when(e.created_at)}</span> · <b className="font-medium">{EVENT_NAMES[e.kind] ?? e.kind}</b>
              {e.detail && <span className="text-muted"> · {e.detail}</span>}{e.amount ? <span className="text-muted"> · {inr(e.amount)}</span> : null}
            </li>
          ))}
          {lastPage && <li className="relative"><span aria-hidden className="absolute -left-[21px] top-1.5 size-2 rounded-full bg-accent" /><span className="text-muted">{when(u.created_at)}</span> · <b className="font-medium">Account created</b></li>}
        </ol>
        {timeline.total > 25 && <Pager base={`/admin/users/${u.id}`} search={s} page={page} pages={pagesFor(timeline.total, per)} total={timeline.total} per={per} />}
      </Block>
      <div className="grid gap-x-6 xl:grid-cols-2">
        <Block title="Watchlist and saved data">
          <p className="text-sm">{watch.length ? watch.map((w) => w.symbol).join(", ") : <span className="text-muted">No stocks on the watchlist.</span>}</p>
          {!!store.length && <p className="mt-3 text-xs text-muted">Saved in the app: {store.map((x) => `${x.key} (${(x.size / 1024).toFixed(1)} KB)`).join(", ")}</p>}
        </Block>
        <Block title="Feedback and review">
          {review && <p className="mb-3 text-sm">“{review.text}” <Chip tone={review.approved ? "good" : "warn"}>{review.approved ? "published" : "waiting"}</Chip></p>}
          {notes.length ? (
            <ul className="space-y-2 text-sm">
              {notes.map((n) => <li key={n.id}><Chip>{n.kind}</Chip> {n.ticket ? <Chip tone={n.status === "open" ? "warn" : "good"}>#OB-{n.id} {n.status}</Chip> : null} <span className="text-muted">{when(n.created_at)}</span><p className="mt-1">{n.message}</p></li>)}
            </ul>
          ) : !review && <p className="text-sm text-muted">Nothing from this user yet.</p>}
        </Block>
      </div>
    </>
  );
}
