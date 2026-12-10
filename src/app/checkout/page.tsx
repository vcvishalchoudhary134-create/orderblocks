import Link from "next/link";
import AppBar from "@/components/AppBar";
import { razorpayReady } from "@/lib/razorpay";
import Billing from "@/components/Billing";
import { SITE, STOCK_COUNT } from "@/content/site";
import { requireUser } from "@/lib/auth";
import { all, get } from "@/lib/db";
import { date } from "@/lib/format";
import { allPlans, getSettings, rupees } from "@/lib/settings";

export const metadata = { title: "Plans & Billing | OrderBlocks" };
// Prices and the UPI id come from the admin dashboard.
export const dynamic = "force-dynamic";

const STATUS: Record<string, [string, string]> = {
  pending: ["Being checked", "bg-amber-400/15 text-amber-300"],
  approved: ["Approved", "bg-bull/15 text-bull"],
  rejected: ["Rejected", "bg-bear/15 text-bear"],
};

// Inside the app shell, so the sidebar stays and "Premium" shows as the current page.
export default async function Page({ searchParams }: PageProps<"/checkout">) {
  const user = await requireUser("/checkout");
  const wanted = (await searchParams).plan;
  const settings = await getSettings();
  const plans = allPlans(settings);
  const now = new Date().getTime();
  const current = user.plus_until > now ? "plus" : user.paid_until > now ? "pro" : "free";
  const trialUsed = !!(await get("SELECT 1 FROM payments WHERE user_id = ? AND plan = 'trial' AND status IN ('pending', 'approved')", user.id));
  const payments = await all<{ id: number; amount: number; days: number; plan: string | null; reference: string; status: string; created_at: number }>(
    "SELECT id, amount, days, plan, reference, status, created_at FROM payments WHERE user_id = ? AND status != 'created' ORDER BY id DESC LIMIT 20", user.id,
  );
  const payLinks = Object.fromEntries(plans.map((p) => [
    p.id, `upi://pay?${new URLSearchParams({ pa: settings.upi, pn: SITE.name, am: String(p.amount), cu: "INR" })}`,
  ]));
  const pro = [`All ${STOCK_COUNT} F&O stocks, both sides`, "Order block charts and liquidity levels", "Market map and sectors", "Trading journal and risk tools", "Works on phone and computer"];
  const features = {
    free: settings.paidOnly
      ? ["Top 3 setups on each side", "Trading journal and risk tools", "Guides and checklists"]
      : ["Full scanner while early access lasts", "Trading journal and risk tools", "Guides and checklists"],
    trial: ["Everything in Pro for 7 days", `All ${STOCK_COUNT} F&O stocks`, "Charts, levels and market map", "No renewal: it simply ends"],
    pro,
    plus: ["Everything in Pro", "Private members' Telegram group", "Live alert when a top stock reaches its zone", "Alerts state facts only: no buy or sell calls"],
  };
  const until = current === "plus" ? date(user.plus_until) : current === "pro" ? date(user.paid_until) : "";

  return (
    <>
      <AppBar user={user} />
      <div className="pb-20 md:pb-0 md:pl-[64px]">
        <header className="flex flex-wrap items-baseline gap-x-4 gap-y-1 border-b border-white/10 px-4 py-2.5 pr-16 sm:pr-52">
          <h1 className="font-display text-lg font-bold">Plans &amp; Billing</h1>
          <span className="text-sm text-muted">Choose a plan, pay by UPI, and see your payments.</span>
        </header>
        <main className="mx-auto max-w-6xl space-y-8 p-4 md:py-8">
          <Billing
            plans={plans} upi={settings.upi} razorpay={razorpayReady()} current={current} until={until} trialUsed={trialUsed}
            features={features} wanted={typeof wanted === "string" ? wanted : undefined} payLinks={payLinks}
          />

          <section>
            <h2 className="mb-3 font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">Payment history</h2>
            <div className="overflow-x-auto rounded-2xl border border-white/10 bg-white/[0.02]">
              {payments.length ? (
                <table className="w-full text-left text-sm">
                  <thead className="font-mono text-[10px] uppercase tracking-[0.14em] text-muted">
                    <tr className="*:px-4 *:py-3 *:font-semibold"><th>Date</th><th>Plan</th><th>Amount</th><th>UPI reference</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {payments.map((p) => {
                      const [label, tone] = STATUS[p.status] ?? [p.status, "bg-white/10 text-ink"];
                      return (
                        <tr key={p.id} className="border-t border-white/[0.06] *:px-4 *:py-3">
                          <td className="whitespace-nowrap">{date(p.created_at)}</td>
                          <td>{p.plan === "trial" ? "Starter" : p.plan?.startsWith("plus") ? "Pro + Telegram" : "Pro"} · {p.days} days</td>
                          <td className="font-mono">{rupees(p.amount)}</td>
                          <td className="font-mono text-muted">{p.reference}</td>
                          <td><span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${tone}`}>{label}</span></td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              ) : (
                <p className="px-4 py-6 text-center text-sm text-muted">No payments yet.</p>
              )}
            </div>
          </section>

          <p className="text-center text-sm text-muted">
            A plan starts once the payment is checked. <Link href="/refund-policy" className="underline">Refund policy</Link> and <Link href="/terms" className="underline">terms</Link>
          </p>
        </main>
      </div>
    </>
  );
}
