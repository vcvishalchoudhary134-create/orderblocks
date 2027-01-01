import CookieSettingsLink from "@/components/CookieSettingsLink";
import Doc from "@/components/Doc";
import { SITE, type Section } from "@/content/site";

export const metadata = {
  title: "Cookie policy | OrderBlocks",
  description: `Which cookies ${SITE.name} uses, why, and how to change your choice.`,
  alternates: { canonical: "/cookie-policy" },
};

const SECTIONS: Section[] = [
  ["What cookies are", "Small files a website stores in your browser. Some are needed for the site to work; others are optional and are set only if you allow them."],
  ["Essential cookies (always on)", "Sign-in cookies (names starting with sb-) keep you signed in and expire when you sign out or after a period without use. ob_consent remembers your cookie choice for 180 days. Without these the site cannot work, so they cannot be turned off."],
  ["Analytics cookies (optional)", "Would help us see which pages are used so we can improve them. We set them only if you turn on Analytics. Right now we do not use any analytics service."],
  ["Advertising cookies (optional)", "Would help measure ads and show relevant ones. We set them only if you turn on Advertising. Right now we do not show ads."],
  ["Google Consent Mode", "If Google tools are added later, they read your choice first: ad_user_data and ad_personalization follow Advertising, and personalization_storage has its own switch. Anything you leave off stays off."],
  ["Changing your choice", "Use Cookie settings at the bottom of any page, or clear this site's cookies in your browser. Turning a category off stops new cookies of that kind; your browser settings can remove ones already stored."],
  ["Contact", `Questions about cookies or your data: ${SITE.email}.`],
];

export default function Page() {
  return (
    <>
      <Doc eyebrow="Legal" title="Cookie policy" intro="Which cookies we use and how to change your choice." sections={SECTIONS} note={`Last updated ${SITE.cookiesUpdated}`} />
      <p className="mx-auto max-w-3xl px-6 pb-16 text-sm"><CookieSettingsLink className="font-semibold text-accent underline underline-offset-4" /></p>
    </>
  );
}
