import Doc from "@/components/Doc";
import { TERMS } from "@/content/legal";
import { SITE } from "@/content/site";

export const metadata = {
  title: "Terms and Conditions | OrderBlocks",
  description: "The terms for using OrderBlocks, the NSE F&O order block scanner: who can use it, plans and payment, what you may do with it, and liability.",
  alternates: { canonical: "/terms" },
};

export default function Page() {
  return <Doc {...TERMS} note={`Last updated ${SITE.legalUpdated}`} />;
}
