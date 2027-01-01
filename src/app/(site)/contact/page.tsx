import Doc from "@/components/Doc";
import { Cards, PageEnd } from "@/components/PageParts";
import type { Metadata } from "next";
import { SHARE, SITE, type Section } from "@/content/site";

const title = "Contact OrderBlocks: Support, Billing and Grievances";
const description = `Contact ${SITE.name}: email, WhatsApp and the grievance officer, for questions about your account, payments or refunds.`;

export const metadata: Metadata = { title, description, alternates: { canonical: "/contact" }, openGraph: { ...SHARE, title, description, url: "/contact" } };

const whatsapp = `https://wa.me/${SITE.phone.replace(/\D/g, "")}`;

const SECTIONS: Section[] = [
  ["Email", `Write to ${SITE.email}. We answer within one working day.`],
  ["WhatsApp", `Message us on WhatsApp at ${SITE.phone}: ${whatsapp}`],
  ["Account and payments", `For a payment, a refund or your plan, write from the email you signed up with and include the payment reference. Refunds are covered by the refund policy: on Pro + Telegram, within ${SITE.refundDays} days of your first purchase.`],
  ["Grievance officer", `${SITE.grievanceOfficer}, ${SITE.business}, ${SITE.city}. Email: ${SITE.email}.`],
  ["What we cannot help with", `${SITE.name} gives analysis only. We cannot say what to buy or sell, and we never ask for your broker login or OTP.`],
];

const FAQ = [
  ["How quickly do you reply?", "Within one working day by email. WhatsApp is usually faster during market hours."],
  ["I paid but my plan did not open. What now?", "Refresh the billing page first. If it still shows no plan, send us the Razorpay payment reference and we will sort it out."],
  ["How do I ask for a refund?", `Email us from your account's email within ${SITE.refundDays} days of your first purchase. Refunds are available on the Pro + Telegram plan only.`],
  ["Can you tell me which stock to trade?", `No. ${SITE.name} gives analysis only and we cannot give tips or advice, by email or anywhere else.`],
  ["How do I delete my account?", "Email us from your account's email and we will delete your account and journal."],
] as const;

export default function Page() {
  return (
    <>
      <Doc eyebrow="Contact" title="Contact us" intro="Questions about your account, a payment or how something works? Reach us here." sections={SECTIONS} />
      <Cards title="Before you write" columns={3} items={[
        ["Payments", "Include the Razorpay payment reference and the email you signed up with."],
        ["Something looks wrong", "Tell us the stock, the timeframe and the time you saw it. A screenshot helps."],
        ["Ideas", "Tell us what you were trying to do. Shipped changes appear on the updates page."],
      ]} tone="panel" />
      <div className="pt-16" />
      <PageEnd path="/contact" name="Contact" faq={FAQ} related={["/pricing", "/about", "/updates", "/blog", "/scanner", "/how-it-works"]} />
    </>
  );
}
