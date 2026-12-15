import type { Metadata } from "next";
import Doc from "@/components/Doc";
import { PageEnd } from "@/components/PageParts";
import { SITE, STOCK_COUNT, type Section, SHARE } from "@/content/site";

const title = "Updates: What Is New in OrderBlocks | OrderBlocks";
const description = `Every change to ${SITE.name} that users can see, newest first: new features, fixes and changes to plans.`;

export const metadata: Metadata = { title, description, alternates: { canonical: "/updates" }, openGraph: { ...SHARE, title, description, url: "/updates" } };

// Newest first. Add an entry when something users can see changes.
const UPDATES: Section[] = [
  ["10 December 2026 · Privacy and articles", "You can now choose which cookies to allow, and change your choice at any time from the footer. A cookie policy explains each one.", "New blog with longer articles on order blocks, liquidity and reading the market. Every feature page now has a worked example, a comparison with doing it by hand and a list of what it does not do."],
  ["10 December 2026 · Sign in with Google", "Sign up or log in with your Google account in one click. Email and password still work."],
  ["10 December 2026 · Plans", "Three plans: a 7-day Starter week, Pro and Pro + Telegram, each a one-time payment that does not renew. Choosing a plan is now the last step of setting up your account, and your answers are kept if you refresh."],
  ["10 December 2026 · Any NSE stock", "Search any stock listed on the NSE and open its chart with zones, even outside the F&O segment. Stocks such as Trident appear in their own Non-F&O group at the end of the sector list."],
  ["10 December 2026 · Faster scanner", "Charts and rankings load straight away when you open the app, using the most recent saved candles while fresh ones arrive."],
  ["3 December 2026 · First version", `Rankings for ${STOCK_COUNT} F&O stocks, order block charts, the market map, sectors, the trading journal and eight guides.`],
];

const FAQ = [
  ["How often does OrderBlocks change?", "Small fixes go out whenever they are ready. Anything you can see is listed here."],
  ["Do updates cost extra?", "No. Every plan gets every update while it is active."],
  ["Can I ask for a feature?", "Yes. Write to us by email or WhatsApp from the contact page."],
  ["Do I need to update an app?", "No. It runs in the browser, so you always have the latest version."],
] as const;

export default function Page() {
  return (
    <>
      <Doc eyebrow="Changelog" title="Updates" intro={`What has changed in ${SITE.name}, newest first.`} sections={UPDATES} />
      <PageEnd path="/updates" name="Updates" faq={FAQ} related={["/scanner", "/pricing", "/how-it-works", "/about", "/contact", "/blog"]} />
    </>
  );
}
