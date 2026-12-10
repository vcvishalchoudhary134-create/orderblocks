import type { Metadata } from "next";
import Link from "next/link";
import PricingSection from "@/components/PricingSection";
import { SITE } from "@/content/site";

const title = "Pricing: Order Block Scanner Plans | OrderBlocks";
const description = `OrderBlocks plans for the NSE F&O order block scanner: start free, pay by UPI only if you upgrade, no auto-renew and a ${SITE.refundDays}-day refund.`;

export const metadata: Metadata = {
  title, description,
  alternates: { canonical: "/pricing" },
  openGraph: { title, description, url: "/pricing" },
};

const FAQ = [
  ["Is there a free plan?", "Yes. Create a free account and use the scanner, charts and journal. During the launch preview every feature is open."],
  ["How do I pay?", "By UPI. Your plan starts once the payment is checked."],
  ["Does it renew automatically?", "No. A plan ends on its date unless you buy again."],
  ["Can I get a refund?", `Yes, within ${SITE.refundDays} days of your first purchase, without giving a reason.`],
  ["What is Pro + Telegram?", "Everything in Pro, plus a private Telegram group with factual zone alerts. Never buy or sell calls."],
  ["Is this investment advice?", `No. ${SITE.name} gives analysis only and is not registered with SEBI.`],
] as const;

export default function Page() {
  return (
    <>
      <PricingSection title="h1" />
      <p className="-mt-10 pb-16 text-center text-ink/70">
        Want the 7-day Starter plan or the members&apos; Telegram group? <Link href="/checkout" className="text-accent underline underline-offset-4">See all plans</Link>
      </p>
      <section className="mx-auto max-w-[1280px] px-6 pb-20 md:px-12">
        <h2 className="font-serif text-3xl font-bold tracking-tight md:text-4xl">Pricing questions</h2>
        <div className="mt-8 grid gap-4 md:grid-cols-2">
          {FAQ.map(([q, a]) => (
            <details key={q} className="card group rounded-2xl px-5 py-4 open:border-accent/50">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-lg font-medium">
                {q}<span aria-hidden className="text-2xl text-muted transition-transform group-open:rotate-45">+</span>
              </summary>
              <p className="mt-3 text-muted">{a}</p>
            </details>
          ))}
        </div>
      </section>
    </>
  );
}
