import { clearIssueList, clearOneIssue, runHousekeeping } from "@/app/actions";
import CopyButton from "@/components/admin/CopyButton";
import { ago, Block, Filter, Head, Kpis, Pager, param, Table, type Search } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { dbLatency, pagesFor, paging } from "@/lib/admin-data";
import { paymentMode, razorpayReady, webhookReady } from "@/lib/razorpay";
import { googleEnabled } from "@/lib/supabase";
import { telegramReady } from "@/lib/telegram";
import { date } from "@/lib/format";
import { issuesPage } from "@/lib/issues";
import { databaseMb, lastHousekeeping, LIMIT_MB } from "@/lib/housekeeping";

export const dynamic = "force-dynamic";

const BASE = "/admin/health";

export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  await requireAdmin();
  const s = await searchParams;
  const source = ["server", "browser"].includes(param(s, "source")) ? param(s, "source") : "";
  const { page, per, offset } = paging(param(s, "page"), param(s, "per"));
  const [log, db, google, size, hk] = await Promise.all([
    issuesPage({ source, per, offset }),
    dbLatency(),
    googleEnabled().catch(() => false),
    databaseMb().catch(() => -1),
    lastHousekeeping(),
  ]);
  // Plain text for the copy buttons: easy to paste into a chat or a ticket.
  const asText = (i: (typeof log.rows)[number]) =>
    `[${i.source}] ${i.place || "-"} · ${i.count}× · last ${new Date(i.last_at).toISOString()}\n${i.message}${i.detail ? `\n${i.detail.replace(/ \| /g, "\n")}` : ""}`;
  const used = size < 0 ? 0 : Math.round((size / LIMIT_MB) * 100);
  const on = (ok: boolean, yes = "set up", no = "not set up") => [ok ? yes : no, "", ok ? "good" : "bad"] as const;
  return (
    <>
      <Head title="Health" text="Whether each service is set up, and errors from the server and from people's browsers. The same error is one row with a count. Cleared after 7 days." />
      <Kpis items={[
        ["Database", db < 0 ? "down" : `${db} ms`, "", db < 0 ? "bad" : "good"],
        ["Razorpay", razorpayReady() ? `${paymentMode()} mode` : "not set up", "", razorpayReady() ? (paymentMode() === "live" ? "good" : "warn") : "bad"],
        ["Webhook secret", ...on(webhookReady())],
        ["Google sign-in", ...on(google, "on", "off")],
        ["Telegram bot", ...on(telegramReady())],
        ["Database size", size < 0 ? "?" : `${size} MB`, `${used}% of ${LIMIT_MB} MB free plan`, used >= 80 ? "bad" : used >= 60 ? "warn" : "good"],
        ["Errors, 7 days", log.times, `${(log.bySource.server ?? 0) + (log.bySource.browser ?? 0)} different`, log.times ? "bad" : "good"],
      ]} />
      <Block title="Database cleanup" action={<form action={runHousekeeping}><button className="btn-quiet text-sm">Clean now</button></form>}>
        <div className="h-2 overflow-hidden rounded-full bg-white/5"><div className={`h-full ${used >= 80 ? "bg-bear" : used >= 60 ? "bg-amber-300" : "bg-bull"}`} style={{ width: `${Math.min(100, used)}%` }} /></div>
        <p className="mt-3 text-sm text-muted">
          Runs by itself every 6 hours. Removes activity older than 180 days, Telegram markers older than 7 days, unfinished welcome forms older than 60 days and checkouts never paid after a year.
          Past 400 MB it keeps only 30 days. Past 450 MB, journal saves that would add data are refused (the browser copy stays). Payments, users, feedback and journals are never deleted.
        </p>
        <p className="mt-2 text-sm">{hk?.last_at ? <>Last run {ago(hk.last_at)}: {hk.deleted} rows removed, {hk.size_mb} MB after{hk.squeezed ? " (kept less history: nearly full)" : ""}.</> : "Not run yet."}</p>
      </Block>
    <Block
      title={`Error log · last 7 days${log.total ? ` (${log.total})` : ""}`}
      action={log.total > 0 && (
        <div className="flex items-center gap-2">
          <CopyButton label={`Copy ${log.rows.length === log.total ? "all" : "this page"}`} text={log.rows.map(asText).join("\n\n---\n\n")} />
          <form action={clearIssueList}><button className="rounded-full border border-line px-2.5 py-0.5 text-xs text-muted hover:border-bear/50 hover:text-bear">Clear all</button></form>
        </div>
      )}
    >
      <div className="mb-3">
        <Filter base={BASE} search={s} name="source" options={[["", "All"], ["server", `Server · ${log.bySource.server ?? 0}`], ["browser", `Browser · ${log.bySource.browser ?? 0}`]]} />
      </div>
      <Table head={["Last seen", "Where", "Error", "Times", "From", ""]} empty={!log.rows.length && "No errors in the last 7 days."}>
        {log.rows.map((i) => (
          <tr key={i.fingerprint} className="border-t border-line align-top">
            <td className="whitespace-nowrap py-2 pr-3">{date(i.last_at)} {new Date(i.last_at).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" })}</td>
            <td className="py-2 pr-3 font-mono text-xs">{i.place || "-"}</td>
            <td className="py-2 pr-3"><span className="font-medium">{i.message}</span>{i.detail && <span className="mt-0.5 line-clamp-3 block break-all font-mono text-[11px] text-muted" title={i.detail}>{i.detail}</span>}</td>
            <td className="py-2 pr-3 font-mono">{i.count}</td>
            <td className="py-2 pr-3"><span className={`rounded-full px-2 py-0.5 text-xs ${i.source === "server" ? "bg-bear/15 text-bear" : "bg-amber-400/15 text-amber-300"}`}>{i.source}</span></td>
            <td className="py-2">
              <div className="flex items-center gap-1.5">
              <CopyButton text={asText(i)} />
              <form action={clearOneIssue}>
                <input type="hidden" name="id" value={i.fingerprint} />
                <button aria-label="Clear this error" title="Clear this error" className="grid size-6 place-items-center rounded-full border border-line text-xs text-muted hover:border-bear/50 hover:text-bear">✕</button>
              </form>
              </div>
            </td>
          </tr>
        ))}
      </Table>
      {log.total > 0 && <Pager base={BASE} search={s} page={page} pages={pagesFor(log.total, per)} total={log.total} per={per} />}
      <p className="mt-3 text-xs text-muted">The same error is one row with a count. Errors older than 7 days go by themselves, and the log never holds more than 300 rows.</p>
    </Block>

    </>
  );
}
