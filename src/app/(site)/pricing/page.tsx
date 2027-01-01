import type { Metadata } from "next";
import { Cards, PageEnd } from "@/components/PageParts";
import PricingSection from "@/components/PricingSection";
import { SITE, SHARE } from "@/content/site";

const title = "Pricing: Order Block Scanner Plans | OrderBlocks";
const description = `OrderBlocks plans for the NSE F&O order block scanner: a 30-day Starter, then Pro monthly or yearly. UPI, card or netbanking, no auto-renew, and a ${SITE.refundDays}-day refund on Pro + Telegram.`;

export const metadata: Metadata = {
  title, description,
  alternates: { canonical: "/pricing" },
  openGraph: { ...SHARE, title, description, url: "/pricing" },
};

const FAQ = [
  ["Is there a free plan?", "No. The Starter plan is a small start for 30 days: the day's top setups, Nifty and Bank Nifty, and 3 stocks of your choice a day. Pro opens every stock, the full market map and the journal."],
  ["How do I pay?", "By UPI, card or netbanking. Your plan starts as soon as the payment goes through."],
  ["Does it renew automatically?", "No. A plan ends on its date unless you buy again."],
  ["Can I get a refund?", `On the Pro + Telegram plan, yes: within ${SITE.refundDays} days of your first purchase, without giving a reason. Starter and Pro payments are not refunded, unless you were charged twice or a fault on our side stopped you using the site.`],
  ["What is Pro + Telegram?", "Everything in Pro, plus alerts on the site for the stocks you pick, desktop alerts while the page is open, and a private Telegram group. Never buy or sell calls."],
  ["Can I switch plans?", "Yes. Buy another plan at any time. The new days are added on top of what is left, so nothing is lost."],
  ["Is this investment advice?", `No. ${SITE.name} gives analysis only and is not registered with SEBI.`],
] as const;

const yes = "✓";
// What each plan opens. Starter is the small entry plan; Pro opens everything; Pro + Telegram adds the group.
const TABLE = [
  ["Live scanner, all F&O stocks", "Top 3 each side", yes, yes],
  ["Order block charts and liquidity levels", yes, yes, yes],
  ["Strength board and market map", "Top setups only", yes, yes],
  ["Search any NSE stock as a chart", "3 a day", yes, yes],
  ["Watchlist", "3 stocks", "30 stocks", "30 stocks"],
  ["Trading journal and risk calculator", "🔒", yes, yes],
  ["Members' guides", yes, yes, yes],
  ["Alerts page with desktop alerts and history", "🔒", "🔒", yes],
  ["Private Telegram group", "🔒", "🔒", yes],
  ["Length", "30 days", "1 month or 1 year", "1 month or 1 year"],
  ["Renews by itself", "No", "No", "No"],
] as const;

const AFTER = [
  ["Pick a plan", "Choose Starter, Pro or Pro + Telegram. Sign up first if you have no account."],
  ["Pay once", "UPI, card or netbanking through Razorpay. We never see your card or UPI PIN."],
  ["Start at once", "Your plan opens as soon as the payment goes through, and the payment shows on your billing page."],
] as const;

const heading = "font-serif font-bold tracking-tight";

export default function Page() {
  return (
    <>
      <PricingSection title="h1" />

      <section className="mx-auto max-w-[1280px] px-6 pb-16 md:px-12">
        <h2 className={`${heading} text-3xl md:text-4xl`}>Compare plans</h2>
        <div className="card mt-8 overflow-x-auto p-0">
          <table className="w-full min-w-[640px] text-left">
            <thead className="border-b border-line text-sm text-muted">
              <tr><th className="p-4 font-medium">Included</th><th className="p-4 font-medium">Starter</th><th className="p-4 font-medium">Pro</th><th className="p-4 font-medium text-accent">Pro + Telegram</th></tr>
            </thead>
            <tbody>
              {TABLE.map(([name, ...cells]) => (
                <tr key={name} className="border-b border-line/60 last:border-0">
                  <td className="p-4 font-semibold">{name}</td>
                  {cells.map((c, i) => <td key={i} className={`p-4 ${c === yes ? "text-bull" : "text-ink/70"}`}>{c}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="border-y border-line bg-panel/60">
        <div className="mx-auto max-w-[1280px] px-6 py-16 md:px-12">
          <h2 className={`${heading} text-3xl md:text-4xl`}>What happens when you pay</h2>
          <ol className="mt-8 grid gap-6 md:grid-cols-3">
            {AFTER.map(([t, text], i) => (
              <li key={t} className="border-t border-white/10 pt-5">
                <span className="font-mono text-sm text-accent">0{i + 1}</span>
                <p className="mt-2 text-lg font-semibold">{t}</p>
                <p className="mt-2 leading-relaxed text-ink/70">{text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <Cards title="Payments and refunds" columns={3} items={[
        ["Secure checkout", "Payments run through Razorpay. Your card and UPI details go to Razorpay, never to us."],
        [`${SITE.refundDays}-day refund`, `On Pro + Telegram, ask within ${SITE.refundDays} days of your first purchase for a full refund. Starter and Pro are not refunded.`],
        ["No auto-debit", "We never save a mandate. When a plan ends, it simply ends until you buy again."],
      ]} />

      <PageEnd path="/pricing" name="Pricing" faq={FAQ} related={["/scanner", "/trading-journal", "/how-it-works", "/about", "/contact", "/blog"]} />
    </>
  );
}
