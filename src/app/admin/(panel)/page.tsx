import Link from "next/link";
import { ago, Block, Chip, inr, Kpis, Table, when, Head } from "@/components/admin/ui";
import { overview, payments, users } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";
import { recentEvents } from "@/lib/events";
import { EVENT_NAMES } from "./activity/names";

export const dynamic = "force-dynamic";

export default async function Page() {
  await requireAdmin();
  const [o, pays, fresh, events] = await Promise.all([
    overview(),
    payments({ since: 0, status: "paid", per: 8, mode: "all" }),
    users({ per: 8 }),
    recentEvents({ limit: 12 }),
  ]);
  const change = o.revenue_last_month ? Math.round(((o.revenue_month - o.revenue_last_month) / o.revenue_last_month) * 100) : null;
  const conversion = o.checkouts_7d ? Math.round((o.paid_7d / o.checkouts_7d) * 100) : 0;
  return (
    <>
      <Head title="Overview" text={`Everything at a glance. Only live payments count as revenue${o.test_paid ? `; ${o.test_paid} test payments (${inr(o.test_amount)}) are left out` : ""}.`} />
      <Kpis items={[
        ["Revenue today", inr(o.revenue_today), `${o.payments_today} payments`, "good"],
        ["This month", inr(o.revenue_month), change === null ? "no last month yet" : `${change >= 0 ? "+" : ""}${change}% vs last month`, change !== null && change < 0 ? "bad" : "good"],
        ["All time", inr(o.revenue_all), `${o.ever_paid} people have paid`],
        ["Paying now", o.paying, `of ${o.users} accounts`],
        ["Online now", o.online, `${o.active_24h} active in 24 h`],
        ["Checkout → paid", `${conversion}%`, `${o.paid_7d} of ${o.checkouts_7d} in 7 days`, conversion < 30 && o.checkouts_7d ? "warn" : undefined],
      ]} />
      <Kpis items={[
        ["New today", o.new_today, `${o.new_7d} in 7 days`],
        ["Finished onboarding", o.onboarded, `${o.users - o.onboarded} not yet`],
        ["UPI to check", o.to_check, "", o.to_check ? "warn" : undefined],
        ["Open tickets", o.open_tickets, "", o.open_tickets ? "warn" : undefined],
        ["Reviews waiting", o.reviews_waiting, "", o.reviews_waiting ? "warn" : undefined],
        ["Accounts", o.users],
      ]} />

      <div className="grid gap-x-6 xl:grid-cols-2">
        <Block title="Latest payments" action={<Link prefetch={false} href="/admin/revenue" className="text-sm text-accent">All payments →</Link>}>
          <Table head={["When", "User", "Plan", "Amount"]} empty={!pays.rows.length && "No payments yet."}>
            {pays.rows.map((p) => (
              <tr key={p.id}>
                <td className="whitespace-nowrap">{when(p.created_at)}</td>
                <td><Link prefetch={false} href={`/admin/users/${p.user_id}`} className="hover:text-accent">{p.name}</Link><span className="block text-xs text-muted">{p.email}</span></td>
                <td>{p.plan ?? `${p.days} days`}</td>
                <td className="font-mono text-bull">{inr(p.amount)}{p.mode === "test" && <> <Chip tone="warn">TEST</Chip></>}</td>
              </tr>
            ))}
          </Table>
        </Block>
        <Block title="Newest accounts" action={<Link prefetch={false} href="/admin/users" className="text-sm text-accent">All users →</Link>}>
          <Table head={["Joined", "User", "Last seen", "Status"]} empty={!fresh.rows.length && "No accounts yet."}>
            {fresh.rows.map((u) => (
              <tr key={u.id}>
                <td className="whitespace-nowrap">{when(u.created_at)}</td>
                <td><Link prefetch={false} href={`/admin/users/${u.id}`} className="hover:text-accent">{u.name}</Link><span className="block text-xs text-muted">{u.email}</span></td>
                <td className="whitespace-nowrap">{ago(u.last_seen)}</td>
                <td>{u.paid_total ? <Chip tone="paid">paid {inr(u.paid_total)}</Chip> : u.onboarding ? <Chip tone="warn">at checkout</Chip> : <Chip>onboarding</Chip>}</td>
              </tr>
            ))}
          </Table>
        </Block>
      </div>

      <Block title="Latest activity" action={<Link prefetch={false} href="/admin/activity" className="text-sm text-accent">Full log →</Link>}>
        <Table head={["When", "What", "Who", "Detail"]} empty={!events.length && "Nothing recorded yet. Sign-ups, logins, checkouts and payments appear here."}>
          {events.map((e) => (
            <tr key={e.id}>
              <td className="whitespace-nowrap">{when(e.created_at)}</td>
              <td><Chip tone={e.kind === "payment_ok" ? "paid" : e.kind === "payment_failed" ? "failed" : undefined}>{EVENT_NAMES[e.kind] ?? e.kind}</Chip></td>
              <td>{e.user_id ? <Link prefetch={false} href={`/admin/users/${e.user_id}`} className="hover:text-accent">{e.name ?? `#${e.user_id}`}</Link> : "-"}</td>
              <td className="text-muted">{e.detail}{e.amount ? ` · ${inr(e.amount)}` : ""}</td>
            </tr>
          ))}
        </Table>
      </Block>
    </>
  );
}
