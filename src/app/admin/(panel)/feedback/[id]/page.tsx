import Link from "next/link";
import { notFound } from "next/navigation";
import { decideFeedback } from "@/app/actions";
import { ago, Chip, Head, isOnline, when } from "@/components/admin/ui";
import TicketChat from "@/components/TicketChat";
import { requireAdmin } from "@/lib/auth";
import { ticketThread } from "@/lib/support";

export const dynamic = "force-dynamic";

// One ticket, or any other feedback, as a chat with the user, and its details beside it.
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  await requireAdmin();
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id < 1) notFound();
  const thread = await ticketThread(id);
  if (!thread) notFound();
  const { ticket: t, messages } = thread;
  const open = t.status === "open";
  return (
    <>
      <p className="mb-2 text-sm"><Link prefetch={false} href="/admin/feedback" className="text-muted hover:text-ink">← Feedback and tickets</Link></p>
      <Head title={t.ticket ? `Ticket #OB-${t.id}` : "Feedback"} text={`${t.name} · ${t.email}`} />
      <div className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1fr)_16rem]">
        <TicketChat ticket={t.id} side="admin" messages={messages} closed={!open} them={t.name} />
        <aside className="panel h-fit space-y-3 p-4 text-sm">
          {/* The chat refreshes every 15 seconds, and this with it. */}
          <p className="flex items-center justify-between gap-3">
            <span className="text-muted">{isOnline(t.last_seen) ? "User" : "Last seen"}</span>
            {isOnline(t.last_seen) ? <Chip tone="good">● online</Chip> : <span title={t.last_seen ? when(t.last_seen) : undefined}>{t.last_seen ? ago(t.last_seen) : "never"}</span>}
          </p>
          {!!t.ticket && <p className="flex items-center justify-between"><span className="text-muted">Status</span><Chip tone={open ? "warn" : "good"}>{open ? "open" : "closed"}</Chip></p>}
          <p className="flex items-center justify-between"><span className="text-muted">Type</span><span>{t.kind}</span></p>
          <p className="flex items-center justify-between"><span className="text-muted">Opened</span><span>{when(t.created_at)}</span></p>
          {t.updated_at > 0 && <p className="flex items-center justify-between"><span className="text-muted">Last message</span><span>{when(t.updated_at)}</span></p>}
          <p className="flex items-center justify-between"><span className="text-muted">Messages</span><span>{messages.length}</span></p>
          {!!t.ticket && <form action={decideFeedback} className="border-t border-line pt-3">
            <input type="hidden" name="id" value={t.id} />
            <input type="hidden" name="status" value={open ? "closed" : "open"} />
            <button className="btn-quiet w-full">{open ? "Mark solved and close" : "Reopen ticket"}</button>
          </form>}
          <Link prefetch={false} href={`/admin/users/${t.user_id}`} className="block text-center text-xs text-accent">Open {t.name}&apos;s account →</Link>
          <p className="text-xs text-muted">The user sees your replies as “OrderBlocks team”, with a red dot on their bell.{!t.ticket && " Your first reply turns this into a ticket, so they can answer."}</p>
        </aside>
      </div>
    </>
  );
}
