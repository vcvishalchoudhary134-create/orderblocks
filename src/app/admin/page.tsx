import { changeUser, clearIssueList, decideFeedback, decidePayment, decideReview, saveSettings, saveTelegram } from "@/app/actions";
import ActionForm from "@/components/ActionForm";
import AppBar from "@/components/AppBar";
import { requireAdmin, type User } from "@/lib/auth";
import { all, get } from "@/lib/db";
import { date } from "@/lib/format";
import { recentIssues } from "@/lib/issues";
import { banner, getSettings, rupees } from "@/lib/settings";
import { seenChats, telegramReady } from "@/lib/telegram";

export const metadata = { title: "Admin | OrderBlocks" };

type Payment = { id: number; name: string; email: string; amount: number; days: number; reference: string; status: string; created_at: number };
type Review = { user_id: number; name: string; text: string; approved: number };
type Note = { id: number; name: string; email: string; kind: string; rating: number | null; mood: string | null; message: string; page: string | null; ticket: number; status: string; created_at: number };

const LIMIT = 100;

export default async function Page({ searchParams }: PageProps<"/admin">) {
  const admin = await requireAdmin();
  const q = String((await searchParams).q ?? "").trim();
  const now = new Date().getTime();
  const settings = await getSettings();
  const chats = await seenChats();
  const stats = (await get<{ users: number; recent: number; premium: number; revenue: number; pending: number }>(
    `SELECT (SELECT COUNT(*) FROM users) users,
            (SELECT COUNT(*) FROM users WHERE created_at > ?) recent,
            (SELECT COUNT(*) FROM users WHERE paid_until > ?) premium,
            (SELECT COALESCE(SUM(amount), 0)::bigint FROM payments WHERE status = 'approved' AND created_at > ?) revenue,
            (SELECT COUNT(*) FROM payments WHERE status = 'pending') pending`,
    now - 7 * 86400_000, now, now - 30 * 86400_000,
  ))!;
  const payments = await all<Payment>(
    `SELECT p.*, u.name, u.email FROM payments p JOIN users u ON u.id = p.user_id WHERE p.status != 'created'
     ORDER BY p.status = 'pending' DESC, p.id DESC LIMIT ${LIMIT}`,
  );
  const users = await all<User>(
    `SELECT id, email, name, role, blocked, paid_until, created_at FROM users
     WHERE strpos(lower(email || ' ' || name), lower(?)) > 0 ORDER BY id DESC LIMIT ${LIMIT}`, q,
  );
  // Open tickets first, then everything else, newest first.
  const notes = await all<Note>(
    `SELECT f.*, u.name, u.email FROM feedback f JOIN users u ON u.id = f.user_id
     ORDER BY f.ticket = 1 AND f.status = 'open' DESC, f.id DESC LIMIT ${LIMIT}`,
  );
  const issues = await recentIssues();
  const reviews = await all<Review>("SELECT r.*, u.name FROM reviews r JOIN users u ON u.id = r.user_id ORDER BY r.approved, r.created_at DESC");

  return (
    <>
      <AppBar user={admin} />
      <div className="pb-20 md:pb-0 md:pl-[64px]"><main className="mx-auto max-w-[1560px] p-4">
        <h1 className="text-2xl font-semibold">Admin</h1>
        <dl className="panel mt-4 grid grid-cols-2 gap-4 p-4 md:grid-cols-5">
          <Stat name="Users" value={stats.users} />
          <Stat name="New in 7 days" value={stats.recent} />
          <Stat name="On premium" value={stats.premium} />
          <Stat name="Payments to check" value={stats.pending} />
          <Stat name="Approved in 30 days" value={rupees(stats.revenue)} />
        </dl>

        <Block title={`Issues · last 7 days${issues.length ? ` (${issues.length})` : ""}`}>
          {issues.length ? (
            <>
              <Table head={["Last seen", "Where", "Error", "Times", "From"]}>
                {issues.map((i) => (
                  <tr key={i.fingerprint} className="border-t border-line align-top">
                    <td className="whitespace-nowrap py-2 pr-3">{date(i.last_at)} {new Date(i.last_at).toLocaleTimeString("en-IN", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit" })}</td>
                    <td className="py-2 pr-3 font-mono text-xs">{i.place || "-"}</td>
                    <td className="py-2 pr-3"><span className="font-medium">{i.message}</span>{i.detail && <span className="mt-0.5 block break-all font-mono text-[11px] text-muted">{i.detail}</span>}</td>
                    <td className="py-2 pr-3 font-mono">{i.count}</td>
                    <td className="py-2"><span className={`rounded-full px-2 py-0.5 text-xs ${i.source === "server" ? "bg-bear/15 text-bear" : "bg-amber-400/15 text-amber-300"}`}>{i.source}</span></td>
                  </tr>
                ))}
              </Table>
              <form action={clearIssueList} className="mt-3"><button className="btn-quiet text-sm">Clear all</button></form>
            </>
          ) : (
            <p className="text-sm text-muted">No errors in the last 7 days.</p>
          )}
        </Block>

        <Block title="Payments">
          {payments.length ? (
            <Table head={["Date", "User", "Plan", "Amount", "UPI reference", "Status"]}>
              {payments.map((p) => (
                <tr key={p.id} className="border-t border-line *:py-2 *:pr-4">
                  <td className="whitespace-nowrap">{date(p.created_at)}</td>
                  <td>{p.name}<span className="block text-muted">{p.email}</span></td>
                  <td>{p.days} days</td><td>{rupees(p.amount)}</td><td>{p.reference}</td>
                  <td>
                    {p.status === "pending" ? (
                      <form action={decidePayment} className="flex gap-2">
                        <input type="hidden" name="id" value={p.id} />
                        <button name="decision" value="approve" className="btn-quiet border-bull">Approve</button>
                        <button name="decision" value="reject" className="btn-quiet">Reject</button>
                      </form>
                    ) : p.status === "approved" ? "Approved" : "Rejected"}
                  </td>
                </tr>
              ))}
            </Table>
          ) : <p className="text-sm text-muted">No payments yet. Check each reference in your UPI app before approving it.</p>}
        </Block>

        <Block title="Users">
          <form className="mb-3 flex max-w-sm gap-2">
            <input name="q" defaultValue={q} placeholder="Name or email" aria-label="Find a user" className="field mt-0" />
            <button className="btn-quiet">Find</button>
          </form>
          <Table head={["Joined", "User", "Premium until", "Change"]}>
            {users.map((u) => (
              <tr key={u.id} className="border-t border-line *:py-2 *:pr-4">
                <td className="whitespace-nowrap">{date(u.created_at)}</td>
                <td>{u.name}{u.role === "admin" && " (admin)"}{u.blocked ? <b className="text-bear"> blocked</b> : null}<span className="block text-muted">{u.email}</span></td>
                <td className="whitespace-nowrap">{u.paid_until > now ? date(u.paid_until) : "None"}</td>
                <td>
                  <form action={changeUser} className="flex flex-wrap gap-2">
                    <input type="hidden" name="id" value={u.id} />
                    <button name="change" value="month" className="btn-quiet">Add 30 days</button>
                    <button name="change" value="year" className="btn-quiet">Add 365 days</button>
                    <button name="change" value="plus" className="btn-quiet">Add 30 days + Telegram</button>
                    {u.paid_until > now && <button name="change" value="end" className="btn-quiet">End premium</button>}
                    {u.id !== admin.id && <button name="change" value={u.blocked ? "unblock" : "block"} className="btn-quiet">{u.blocked ? "Unblock" : "Block"}</button>}
                  </form>
                </td>
              </tr>
            ))}
          </Table>
          {users.length === LIMIT && <p className="mt-2 text-sm text-muted">Showing the newest {LIMIT}. Search to find others.</p>}
        </Block>

        <Block title="Reviews">
          {reviews.length ? reviews.map((r) => (
            <form key={r.user_id} action={decideReview} className="flex items-start gap-4 border-t border-line py-3 text-sm">
              <input type="hidden" name="id" value={r.user_id} />
              <p className="flex-1">{r.text}<span className="block text-muted">{r.name}</span></p>
              <button name="decision" value={r.approved ? "hide" : "publish"} className="btn-quiet">{r.approved ? "Hide" : "Publish"}</button>
            </form>
          )) : <p className="text-sm text-muted">No reviews yet. Users write them from their account page.</p>}
        </Block>

        <Block title="Settings">
          <ActionForm action={saveSettings} button="Save settings" className="max-w-sm text-sm">
            <label>UPI ID for payments<input name="upi" defaultValue={settings.upi} placeholder="name@bank" className="field" /></label>
            <p className="mt-1 text-muted">Leave empty to keep checkout closed.</p>
            <label className="mt-3 block">Monthly price in rupees<input name="monthly" type="number" min="1" defaultValue={settings.monthly} className="field" /></label>
            <label className="mt-3 block">Yearly price in rupees<input name="yearly" type="number" min="1" defaultValue={settings.yearly} className="field" /></label>
            <label className="mt-3 block">Starter (7 days, once per account) in rupees<input name="trial" type="number" min="1" defaultValue={settings.trial} className="field" /></label>
            <label className="mt-3 block">Pro + Telegram monthly in rupees<input name="plus" type="number" min="1" defaultValue={settings.plus} className="field" /></label>
            <label className="mt-3 block">Pro + Telegram yearly in rupees<input name="plusYearly" type="number" min="1" defaultValue={settings.plusYearly} className="field" /></label>
            <label className="mt-5 block">Promotion banner text<input name="bannerText" maxLength={160} defaultValue={settings.bannerText} placeholder={banner({ ...settings, bannerText: "" })?.text ?? ""} className="field" /></label>
            <p className="mt-1 text-muted">Leave empty for the automatic message shown above. Type off to hide the banner.</p>
            <label className="mt-3 block">Banner link<input name="bannerLink" defaultValue={settings.bannerLink} placeholder="/register" className="field" /></label>
            <p className="mt-4 text-muted">The app is paid only: new accounts choose a plan at the end of the welcome questions and pay before it opens.</p>
          </ActionForm>
        </Block>

        <Block title={`Feedback and tickets (${notes.filter((n) => n.ticket && n.status === "open").length} open)`}>
          {notes.length ? (
            <ul className="space-y-2">
              {notes.map((n) => (
                <li key={n.id} className={`panel p-4 ${n.ticket && n.status === "open" ? "border-amber-300/40" : ""}`}>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {n.ticket ? <b className="rounded bg-amber-300/15 px-1.5 py-0.5 font-mono text-amber-300">#OB-{n.id}</b> : null}
                    <span className="rounded bg-white/5 px-1.5 py-0.5 uppercase tracking-wider text-muted">{n.kind}</span>
                    {n.rating && <span className="text-amber-300">{"★".repeat(n.rating)}<span className="text-white/15">{"★".repeat(5 - n.rating)}</span></span>}
                    {n.mood && <span className={n.mood === "good" ? "text-bull" : "text-bear"}>{n.mood === "good" ? "👍 Good" : "👎 Bad"}</span>}
                    <span className="text-muted">{n.name} · {n.email} · {date(n.created_at)}{n.page ? ` · ${n.page}` : ""}</span>
                    {n.ticket ? (
                      <form action={decideFeedback} className="ml-auto flex items-center gap-2">
                        <input type="hidden" name="id" value={n.id} />
                        <input type="hidden" name="status" value={n.status === "open" ? "closed" : "open"} />
                        <span className={n.status === "open" ? "text-amber-300" : "text-bull"}>{n.status === "open" ? "Open" : "Closed"}</span>
                        <button className="btn-quiet">{n.status === "open" ? "Close ticket" : "Reopen"}</button>
                      </form>
                    ) : null}
                  </div>
                  <p className="mt-2 whitespace-pre-wrap text-sm">{n.message}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-muted">No feedback yet.</p>
          )}
        </Block>

        <Block title="Telegram">
          {telegramReady() ? (
            <ActionForm action={saveTelegram} button="Save and send a test message" className="max-w-sm text-sm">
              <input type="hidden" name="test" value="1" />
              <p className="text-muted">
                Add the bot to both chats as an admin (with permission to invite and remove members). Each chat then appears below.
                The paid chat gets every live alert; the free chat gets a summary after the open and after the close.
              </p>
              {(["tgFree", "tgPaid"] as const).map((key) => (
                <label key={key} className="mt-3 block">
                  {key === "tgFree" ? "Free chat" : "Paid chat"}
                  <select name={key} defaultValue={settings[key]} className="field">
                    <option value="">None</option>
                    {chats.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                  </select>
                </label>
              ))}
            </ActionForm>
          ) : (
            <p className="max-w-xl text-sm text-muted">
              Create a bot with @BotFather on Telegram, put its token in .env as TELEGRAM_BOT_TOKEN, set SITE_URL to this site&apos;s address,
              and restart the server. Then add the bot to your free and paid chats as an admin.
            </p>
          )}
        </Block>
      </main></div>
    </>
  );
}

function Stat({ name, value }: { name: string; value: string | number }) {
  return <div><dt className="text-sm text-muted">{name}</dt><dd className="text-2xl font-semibold">{value}</dd></div>;
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return <section className="mt-10"><h2 className="mb-3 text-lg font-semibold">{title}</h2>{children}</section>;
}

function Table({ head, children }: { head: string[]; children: React.ReactNode }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead className="text-muted"><tr>{head.map((h) => <th key={h} className="pb-1 font-normal">{h}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
