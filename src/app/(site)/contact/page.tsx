import Doc from "@/components/Doc";
import MoreSections from "@/components/MoreSections";
import { SITE, type Section } from "@/content/site";

export const metadata = {
  title: "Contact | OrderBlocks",
  description: `Contact ${SITE.name}: email, WhatsApp and the grievance officer, for questions about your account, payments or refunds.`,
  alternates: { canonical: "/contact" },
};

const whatsapp = `https://wa.me/${SITE.phone.replace(/\D/g, "")}`;

const SECTIONS: Section[] = [
  ["Email", `Write to ${SITE.email}. We answer within one working day.`],
  ["WhatsApp", `Message us on WhatsApp at ${SITE.phone}: ${whatsapp}`],
  ["Account and payments", `For a payment, a refund or your plan, write from the email you signed up with and include the payment reference. Refunds are covered by the refund policy: within ${SITE.refundDays} days of your first purchase.`],
  ["Grievance officer", `${SITE.grievanceOfficer}, ${SITE.business}, ${SITE.city}. Email: ${SITE.email}.`],
  ["What we cannot help with", `${SITE.name} gives analysis only. We cannot say what to buy or sell, and we never ask for your broker login or OTP.`],
];

export default function Page() {
  return (
    <>
      <Doc eyebrow="Contact" title="Contact us" intro="Questions about your account, a payment or how something works? Reach us here." sections={SECTIONS} />
      <MoreSections />
    </>
  );
}
