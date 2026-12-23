import Link from "next/link";
import { notFound } from "next/navigation";
import AppBar from "@/components/AppBar";
import TicketChat from "@/components/TicketChat";
import { requireUser } from "@/lib/auth";
import { ticketThread } from "@/lib/support";

export const metadata = { title: "Support ticket | OrderBlocks" };
export const dynamic = "force-dynamic";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser("/app/support");
  const id = Number((await params).id);
  if (!Number.isSafeInteger(id) || id < 1) notFound();
  // Only the user's own tickets.
  const thread = await ticketThread(id, user.id);
  if (!thread) notFound();
  const { ticket, messages } = thread;
  return (
    <>
      <AppBar user={user} />
      <div className="pb-20 md:pb-0 md:pl-[64px]">
        <header className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-white/10 px-4 py-2.5 min-h-12 pr-16 sm:pr-72">
          <Link href="/app/support" className="text-sm text-muted hover:text-ink">← Support</Link>
          <h1 className="font-display text-lg font-bold">Ticket <span className="font-mono text-amber-300">#OB-{ticket.id}</span></h1>
          <span className={`rounded-full px-2 py-0.5 text-xs ${ticket.status === "open" ? "bg-amber-300/15 text-amber-300" : "bg-bull/15 text-bull"}`}>{ticket.status === "open" ? "Open" : "Solved"}</span>
        </header>
        <main className="mx-auto max-w-3xl p-4 md:py-6">
          <TicketChat ticket={ticket.id} side="user" messages={messages} closed={ticket.status !== "open"} them="OrderBlocks team" />
        </main>
      </div>
    </>
  );
}
