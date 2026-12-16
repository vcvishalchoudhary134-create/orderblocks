import { decideFeedback, decideReview } from "@/app/actions";
import { Icon, ICONS } from "@/components/Feedback";
import { Block, Head, Pager, param, type Search } from "@/components/admin/ui";
import { pagesFor, paging } from "@/lib/admin-data";
import Link from "next/link";
import { all, get } from "@/lib/db";
import { supportReady } from "@/lib/support";
import { date } from "@/lib/format";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

type Review = { user_id: number; name: string; text: string; approved: number };
type Note = { id: number; name: string; email: string; kind: string; rating: number | null; mood: string | null; message: string; page: string | null; ticket: number; status: string; created_at: number; admin_unread: number; replies: number };

const BASE = "/admin/feedback";

export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  await requireAdmin();
  const s = await searchParams;
  const np = paging(param(s, "page"), param(s, "per"));
  const rp = paging(param(s, "rpage"), param(s, "rper"));
  await supportReady();
  // Tickets with a new message from the user first, then open tickets, then everything else. Reviews waiting first.
  const [notes, counts, reviews, reviewCount] = await Promise.all([
    all<Note>(
      `SELECT f.*, u.name, u.email, (SELECT COUNT(*)::int FROM ticket_messages m WHERE m.ticket_id = f.id) replies
       FROM feedback f JOIN users u ON u.id = f.user_id
       ORDER BY f.admin_unread DESC, f.ticket = 1 AND f.status = 'open' DESC, GREATEST(f.updated_at, f.created_at) DESC LIMIT ${np.per} OFFSET ${np.offset}`,
    ),
    get<{ n: number; open: number }>("SELECT COUNT(*)::int n, COUNT(*) FILTER (WHERE ticket = 1 AND status = 'open')::int open FROM feedback"),
    all<Review>(`SELECT r.*, u.name FROM reviews r JOIN users u ON u.id = r.user_id ORDER BY r.approved, r.created_at DESC LIMIT ${rp.per} OFFSET ${rp.offset}`),
    get<{ n: number }>("SELECT COUNT(*)::int n FROM reviews"),
  ]);
  const total = counts?.n ?? 0;
  const reviewTotal = reviewCount?.n ?? 0;
  return (
    <>
      <Head title="Feedback" text="Tickets, ideas and ratings from inside the app, and reviews waiting to be published." />
    <Block title={`Feedback and tickets (${counts?.open ?? 0} open)`}>
      {notes.length ? (
        <ul className="space-y-2">
          {notes.map((n) => (
            <li key={n.id} className={`panel p-4 ${n.ticket && n.status === "open" ? "border-amber-300/40" : ""}`}>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                {n.ticket ? <b className="rounded bg-amber-300/15 px-1.5 py-0.5 font-mono text-amber-300">#OB-{n.id}</b> : null}
                <span className="rounded bg-white/5 px-1.5 py-0.5 uppercase tracking-wider text-muted">{n.kind}</span>
                {n.rating && <span className="flex text-amber-300" aria-label={`${n.rating} of 5`}>{[1, 2, 3, 4, 5].map((k) => <Icon key={k} d={ICONS.star} size={12} fill={k <= n.rating!} className={k > n.rating! ? "text-white/20" : ""} />)}</span>}
                {n.mood && <span className={`flex items-center gap-1 ${n.mood === "good" ? "text-bull" : "text-bear"}`}><Icon d={n.mood === "good" ? ICONS.up : ICONS.down} size={12} />{n.mood === "good" ? "Good" : "Bad"}</span>}
                <span className="text-muted">{n.name} · {n.email} · {date(n.created_at)}{n.page ? ` · ${n.page}` : ""}</span>
                <span className="ml-auto flex items-center gap-2">
                {n.ticket ? (
                  <form action={decideFeedback} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={n.id} />
                    <input type="hidden" name="status" value={n.status === "open" ? "closed" : "open"} />
                    <span className={n.status === "open" ? "text-amber-300" : "text-bull"}>{n.status === "open" ? "Open" : "Closed"}</span>
                    <button className="btn-quiet">{n.status === "open" ? "Close ticket" : "Reopen"}</button>
                  </form>
                ) : null}
                  <Link prefetch={false} href={`/admin/feedback/${n.id}`} className={`relative rounded-full px-3 py-1 text-xs font-semibold ${n.admin_unread ? "bg-accent text-page" : "border border-accent/40 text-accent hover:bg-accent/10"}`}>
                    {n.admin_unread ? "New message · Reply" : n.replies ? `Chat · ${n.replies}` : "Reply"}
                  </Link>
                </span>
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm">{n.message}</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted">No feedback yet.</p>
      )}
      {total > 25 && <Pager base={BASE} search={s} page={np.page} pages={pagesFor(total, np.per)} total={total} per={np.per} />}
    </Block>

    <Block title="Reviews">
      {reviews.length ? reviews.map((r) => (
        <form key={r.user_id} action={decideReview} className="flex items-start gap-4 border-t border-line py-3 text-sm">
          <input type="hidden" name="id" value={r.user_id} />
          <p className="flex-1">{r.text}<span className="block text-muted">{r.name}</span></p>
          <button name="decision" value={r.approved ? "hide" : "publish"} className="btn-quiet">{r.approved ? "Hide" : "Publish"}</button>
        </form>
      )) : <p className="text-sm text-muted">No reviews yet. Users write them from their account page.</p>}
      {reviewTotal > 25 && <Pager base={BASE} search={s} page={rp.page} pages={pagesFor(reviewTotal, rp.per)} total={reviewTotal} per={rp.per} pageKey="rpage" perKey="rper" />}
    </Block>

    </>
  );
}
