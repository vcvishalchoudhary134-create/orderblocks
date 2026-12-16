import Link from "next/link";
import { Block, Chip, Filter, Head, inr, Kpis, Pager, param, Range, Table, when, type Search } from "@/components/admin/ui";
import { checkoutFunnel, onboardingDropoff, outcome, paging, payments, rangeStart, readDays } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";
const BASE = "/admin/checkouts";
// Live by default: test-mode checkouts are kept apart so they do not skew the numbers.
const MODE = [["live", "Live"], ["test", "Test"], ["all", "Both"]] as const;
const RESULT = [["all", "All"], ["paid", "Paid"], ["failed", "Failed"], ["left", "Left unpaid"]] as const;
// The welcome questions, in order. The last one is the plan, then checkout.
const STEPS = ["Experience", "Markets", "Style", "Goals", "Stocks to watch", "Alerts", "Plan"];

// A ready email to someone who opened checkout and did not pay.
const followUp = (email: string, name: string, plan: string | null) =>
  `mailto:${email}?subject=${encodeURIComponent("Your OrderBlocks plan")}&body=${encodeURIComponent(
    `Hi ${name.split(" ")[0]},\n\nWe saw you started paying for the ${plan ?? "OrderBlocks"} plan but it did not go through. Did something go wrong? Reply here and we will help.\n\nThe OrderBlocks team`,
  )}`;

export default async function Page({ searchParams }: { searchParams: Promise<Search> }) {
  await requireAdmin();
  const s = await searchParams;
  const since = rangeStart(readDays(s.days));
  const { page, per } = paging(param(s, "page"), param(s, "per"));
  const status = param(s, "status") || "all";
  const mode = param(s, "mode") || "live";
  const [funnel, drop, list] = await Promise.all([
    checkoutFunnel(since, mode),
    onboardingDropoff(),
    // Razorpay attempts only; UPI payments are checked by hand on the revenue page.
    payments({ since, status, page, per, provider: "razorpay", mode }),
  ]);
  const t = funnel.reduce((a, f) => ({ opened: a.opened + f.opened, paid: a.paid + f.paid, failed: a.failed + f.failed, left: a.left + f.left }), { opened: 0, paid: 0, failed: 0, left: 0 });
  const rate = (n: number, of: number) => (of ? `${Math.round((n / of) * 100)}%` : "-");
  const stuck = drop.rows.reduce((a, r) => a + r.n, 0);
  return (
    <>
      <Head title="Checkouts" text="Every time someone opens Razorpay: who paid, whose payment failed and who closed it without paying. Live mode unless you pick Test.">
        <Range base={BASE} search={s} />
      </Head>
      <Kpis items={[
        ["Opened checkout", t.opened],
        ["Paid", t.paid, rate(t.paid, t.opened), "good"],
        ["Failed", t.failed, "card or UPI declined", t.failed ? "bad" : undefined],
        ["Left unpaid", t.left, "closed Razorpay", t.left ? "warn" : undefined],
        ["Conversion", rate(t.paid, t.opened), "opened → paid"],
        ["Reached payment, not paid", drop.unpaid, "all time", drop.unpaid ? "warn" : undefined],
      ]} />
      <div className="grid gap-x-6 xl:grid-cols-2">
        <Block title="By plan">
          <Table head={["Plan", "Opened", "Paid", "Failed", "Left", "Conversion", "Revenue"]} empty={!funnel.length && "No checkouts in this range."}>
            {funnel.map((f) => (
              <tr key={f.plan}>
                <td>{f.plan}</td><td>{f.opened}</td><td className="text-bull">{f.paid}</td><td className="text-bear">{f.failed}</td>
                <td className="text-amber-300">{f.left}</td><td>{rate(f.paid, f.opened)}</td><td className="font-mono">{inr(f.amount)}</td>
              </tr>
            ))}
          </Table>
        </Block>
        <Block title={`Stopped during onboarding (${stuck})`}>
          <p className="mb-3 text-sm text-muted">People who signed up but have not finished, by the step they stopped on. Onboarding is finished once the plan is paid.</p>
          <Table head={["Step", "People"]} empty={!drop.rows.length && "Nobody is stuck in onboarding."}>
            {drop.rows.map((r) => (
              <tr key={String(r.step)}><td>{r.step === null ? "Not started" : `${r.step + 1}. ${STEPS[r.step] ?? "?"}`}</td><td>{r.n}</td></tr>
            ))}
          </Table>
        </Block>
      </div>
      <Block title="Checkout attempts">
        <div className="mb-4 space-y-2"><Filter base={BASE} search={s} name="mode" options={MODE} label="Mode" /><Filter base={BASE} search={s} name="status" options={RESULT} /></div>
        <Table head={["When", "User", "Plan", "Amount", "Result", "Reason", "Follow up"]} empty={!list.rows.length && "No checkout attempts match."}>
          {list.rows.map((p) => {
            const result = outcome(p);
            return (
              <tr key={p.id}>
                <td className="whitespace-nowrap">{when(p.created_at)}</td>
                <td><Link prefetch={false} href={`/admin/users/${p.user_id}`} className="hover:text-accent">{p.name}</Link><span className="block text-xs text-muted">{p.email}</span></td>
                <td>{p.plan ?? "-"}</td>
                <td className="font-mono">{inr(p.amount)}</td>
                <td><Chip>{result}</Chip>{p.mode === "test" && <> <Chip tone="warn">TEST</Chip></>}</td>
                <td className="max-w-64 text-xs text-muted">{p.note ?? (result === "open" ? "still on the payment screen" : "")}</td>
                <td>{(result === "failed" || result === "left") && <a href={followUp(p.email, p.name, p.plan)} className="btn-quiet text-xs">Email them</a>}</td>
              </tr>
            );
          })}
        </Table>
        <Pager base={BASE} search={s} page={page} pages={list.pages} total={list.total} per={per} />
      </Block>
    </>
  );
}
