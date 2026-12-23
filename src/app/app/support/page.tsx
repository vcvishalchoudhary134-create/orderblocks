import Link from "next/link";
import AppBar from "@/components/AppBar";
import Feedback from "@/components/Feedback";
import { requireUser } from "@/lib/auth";
import { userTickets } from "@/lib/support";

export const metadata = { title: "Support | OrderBlocks" };
export const dynamic = "force-dynamic";

const when = (ms: number) => new Date(ms).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

// The user's support tickets. Each opens as a chat with the team.
export default async function Page() {
  const user = await requireUser("/app/support");
  const tickets = await userTickets(user.id);
  return (
    <>
      <AppBar user={user} />
      <div className="pb-20 md:pb-0 md:pl-[64px]">
        <header className="flex items-baseline gap-4 border-b border-white/10 px-4 py-2.5 min-h-12 pr-16 sm:pr-72">
          <h1 className="font-display text-lg font-bold">Support</h1>
          <span className="text-sm text-muted">Your tickets and our replies.</span>
        </header>
        <main className="mx-auto max-w-3xl space-y-4 p-4 md:py-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted">{tickets.length} ticket{tickets.length === 1 ? "" : "s"} · {tickets.filter((t) => t.status === "open").length} open</p>
            <Feedback label="New ticket" start="issue" className="btn flex cursor-pointer items-center gap-2 px-4 py-2 text-sm [&_svg]:size-4" />
          </div>
          {tickets.length ? (
            <ul className="space-y-2">
              {tickets.map((t) => {
                const last = t.last_text ?? t.message;
                return (
                  <li key={t.id}>
                    <Link href={`/app/support/${t.id}`} className={`glass flex items-start gap-3 rounded-2xl border p-4 transition hover:border-accent/40 ${t.user_unread ? "border-accent/40" : ""}`}>
                      <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-2 text-xs">
                          <b className="font-mono text-amber-300">#OB-{t.id}</b>
                          <span className={`rounded-full px-2 py-0.5 ${t.status === "open" ? "bg-amber-300/15 text-amber-300" : "bg-bull/15 text-bull"}`}>{t.status === "open" ? "Open" : "Solved"}</span>
                          {!!t.user_unread && <span className="rounded-full bg-accent px-2 py-0.5 font-semibold text-page">New reply</span>}
                          <span className="ml-auto text-muted">{when(t.updated_at || t.created_at)}</span>
                        </span>
                        <span className="mt-1.5 block truncate font-medium">{t.message}</span>
                        <span className="mt-0.5 block truncate text-sm text-muted">
                          {t.last_author === "admin" ? "Team: " : t.last_text ? "You: " : ""}{last}
                        </span>
                      </span>
                      <span aria-hidden className="self-center text-muted">→</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="grid place-items-center rounded-2xl border border-dashed border-line p-10 text-center text-sm text-muted">
              <p>No tickets yet. Report an issue and it shows up here as a chat with our team.</p>
            </div>
          )}
        </main>
      </div>
    </>
  );
}
