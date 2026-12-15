import Link from "next/link";
import { decidePayment } from "@/app/actions";
import { Bars, Block, Chip, DayChart, Filter, Head, hrefWith, inr, Kpis, Pager, param, Range, SearchBox, Table, when, type Search } from "@/components/admin/ui";
import { DAY, outcome, overview, paging, payments, rangeStart, readDays, revenueByDay, revenueByPlan, todayStart } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";
const BASE = "/admin/revenue";
// Test payments (Razorpay test keys) are listed under Test and never counted as revenue.
const MODE = [["live", "Live"], ["test", "Test"], ["all", "Both"]] as const;
const STATUS = [["all", "All"], ["paid", "Paid"], ["to check", "UPI to check"], ["failed", "Failed"], ["left", "Left unpaid"]] as const;

export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  await requireAdmin();
  const s = await searchParams;
  const days = readDays(s.days);
  const since = rangeStart(days);
  const { page, per } = paging(param(s, "page"), param(s, "per"));
  // The chart shows each day in the range; "all time" shows the last 90 days.
  const chartFrom = days === 0 ? todayStart() - 89 * DAY : days === 1 ? todayStart() - 13 * DAY : todayStart() - (days - 1) * DAY;
  const [o, list, byDay, byPlan] = await Promise.all([
    overview(),
    payments({ since, status: param(s, "status") || "all", q: param(s, "q"), mode: param(s, "mode") || "live", page, per }),
    revenueByDay(chartFrom),
    revenueByPlan(since),
  ]);
  const inRange = byPlan.reduce((a, x) => ({ amount: a.amount + x.amount, count: a.count + x.count }), { amount: 0, count: 0 });
  const points = Array.from({ length: Math.round((todayStart() - chartFrom) / DAY) + 1 }, (_, i) => {
    const d = chartFrom + i * DAY;
    const hit = byDay.find((x) => Math.abs(x.day - d) < DAY / 2);
    return { day: d, value: hit?.amount ?? 0, title: `${new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}: ${inr(hit?.amount ?? 0)} from ${hit?.count ?? 0} payments` };
  });
  const change = o.revenue_last_month ? Math.round(((o.revenue_month - o.revenue_last_month) / o.revenue_last_month) * 100) : null;
  return (
    <>
      <Head title="Revenue" text="Live payments only: test-mode payments are never counted. Razorpay payments are approved automatically once Razorpay confirms them.">
        <Range base={BASE} search={s} />
      </Head>
      <Kpis items={[
        ["In this range", inr(inRange.amount), `${inRange.count} payments`, "good"],
        ["Today", inr(o.revenue_today), `${o.payments_today} payments`],
        ["This month", inr(o.revenue_month), change === null ? "" : `${change >= 0 ? "+" : ""}${change}% vs last month`, change !== null && change < 0 ? "bad" : undefined],
        ["Last month", inr(o.revenue_last_month)],
        ["All time", inr(o.revenue_all), `${o.ever_paid} paying people ever`],
        ["Average payment", inr(inRange.count ? inRange.amount / inRange.count : 0), "in this range"],
        ["Test payments", o.test_paid, `${inr(o.test_amount)} · not counted`, o.test_paid ? "warn" : undefined],
      ]} />
      <div className="grid gap-x-6 xl:grid-cols-[2fr_1fr]">
        <Block title="Money in per day"><DayChart points={points} label="payments" /></Block>
        <Block title="By plan"><Bars rows={byPlan.map((p) => ({ label: p.plan, value: p.amount, text: `${inr(p.amount)} · ${p.count}` }))} /></Block>
      </div>
      <Block title="Payments" action={<Link prefetch={false} href={hrefWith("/admin/export/payments", s, {})} className="btn-quiet text-sm">Download CSV</Link>}>
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-2"><Filter base={BASE} search={s} name="mode" options={MODE} label="Mode" /><Filter base={BASE} search={s} name="status" options={STATUS} /></div>
          <SearchBox search={s} placeholder="Name, email or payment id" keep={["days", "status", "mode"]} />
        </div>
        <Table head={["When", "User", "Plan", "Amount", "How", "Reference", "Result"]} empty={!list.rows.length && "No payments match."}>
          {list.rows.map((p) => {
            const result = outcome(p);
            return (
              <tr key={p.id}>
                <td className="whitespace-nowrap">{when(p.created_at)}</td>
                <td><Link prefetch={false} href={`/admin/users/${p.user_id}`} className="hover:text-accent">{p.name}</Link><span className="block text-xs text-muted">{p.email}</span></td>
                <td>{p.plan ?? "-"}<span className="block text-xs text-muted">{p.days} days</span></td>
                <td className="font-mono">{inr(p.amount)}</td>
                <td>{p.provider === "razorpay" ? "Razorpay" : "UPI"}{p.mode === "test" && <> <Chip tone="warn">TEST</Chip></>}</td>
                <td className="max-w-56 break-all font-mono text-xs">{p.payment_id ?? p.reference}{p.note && <span className="mt-0.5 block font-sans text-bear">{p.note}</span>}</td>
                <td>
                  {p.status === "pending" ? (
                    <form action={decidePayment} className="flex gap-2">
                      <input type="hidden" name="id" value={p.id} />
                      <button name="decision" value="approve" className="btn-quiet border-bull">Approve</button>
                      <button name="decision" value="reject" className="btn-quiet">Reject</button>
                    </form>
                  ) : <Chip>{result}</Chip>}
                </td>
              </tr>
            );
          })}
        </Table>
        <Pager base={BASE} search={s} page={page} pages={list.pages} total={list.total} per={per} />
      </Block>
    </>
  );
}
