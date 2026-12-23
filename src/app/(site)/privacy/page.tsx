import Doc from "@/components/Doc";
import { PRIVACY } from "@/content/legal";
import { SITE } from "@/content/site";

export const metadata = {
  title: "Privacy Policy | OrderBlocks",
  description: "What personal data OrderBlocks stores, why, who it is shared with, how cookies are used, and how to ask us to correct or delete it.",
  alternates: { canonical: "/privacy" },
};

export default function Page() {
  return <Doc {...PRIVACY} note={`Last updated ${SITE.legalUpdated}`} />;
}
