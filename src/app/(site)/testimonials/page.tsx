import Link from "next/link";
import { Cards, PageEnd } from "@/components/PageParts";
import { SITE } from "@/content/site";
import { all } from "@/lib/db";

export const metadata = {
  title: "Reviews | OrderBlocks",
  description: `What paying users say about ${SITE.name}, the NSE F&O order block scanner. Published as written; we never pay for reviews.`,
  alternates: { canonical: "/testimonials" },
};

const FAQ = [
  ["Who can write a review?", "Anyone with an account, from the account page in the app."],
  ["Are reviews edited?", "No. They are published as written, or not at all. We only hold back spam, abuse and anything that reads as a stock tip."],
  ["Do you pay for reviews?", "No. Nobody is paid or given a discount for a review."],
  ["Do reviews show trading results?", "We do not publish profit claims. Results depend on the trader, not on a tool."],
] as const;
export const dynamic = "force-dynamic";

export default async function Page() {
  const reviews = await all<{ id: number; name: string; text: string }>(
    "SELECT u.id, u.name, r.text FROM reviews r JOIN users u ON u.id = r.user_id WHERE r.approved = 1 ORDER BY r.created_at DESC",
  );
  return (
    <>
    <div className="mx-auto max-w-5xl px-6 md:px-12 py-14">
      <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-accent">Reviews</p>
      <h1 className="font-serif text-5xl font-bold tracking-tight md:text-6xl">What users say</h1>
      {reviews.map((r) => (
        <figure key={r.id} className="mt-6 border-t border-line pt-5">
          <blockquote className="text-lg">{r.text}</blockquote>
          <figcaption className="mt-2 text-muted">{r.name}</figcaption>
        </figure>
      ))}
      {!reviews.length && (
        <p className="mt-3 text-lg text-muted">
          {SITE.name} is new, so there are no reviews yet. <Link href="/register" className="text-ink underline underline-offset-4">Try it yourself</Link>.
        </p>
      )}
    </div>
    <Cards title="How reviews work" columns={3} items={[
      ["Signed-in users only", "Every review comes from a real account, written from inside the app."],
      ["Published as written", "No edits, no cherry-picked quotes."],
      ["No profit claims", "Reviews about returns are not published; a tool cannot promise results."],
    ]} tone="panel" />
    <div className="pt-16" />
    <PageEnd path="/testimonials" name="Reviews" faq={FAQ} related={["/scanner", "/pricing", "/about", "/trading-journal", "/updates", "/contact"]} />
    </>
  );
}
