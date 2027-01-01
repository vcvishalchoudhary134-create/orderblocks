import Doc from "@/components/Doc";
import { REFUNDS } from "@/content/legal";
import { SITE } from "@/content/site";

export const metadata = {
  title: "Refund Policy | OrderBlocks",
  description: `The OrderBlocks refund policy: a full refund on the Pro + Telegram plan within ${SITE.refundDays} days of your first purchase, and how to ask for one by email.`,
  alternates: { canonical: "/refund-policy" },
};

export default function Page() {
  return <Doc {...REFUNDS} note={`Last updated ${SITE.refundPolicyUpdated}`} />;
}
