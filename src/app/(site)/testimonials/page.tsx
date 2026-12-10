import Link from "next/link";
import MoreSections from "@/components/MoreSections";
import { SITE } from "@/content/site";
import { all } from "@/lib/db";

export const metadata = { title: "Reviews | OrderBlocks" };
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
    <MoreSections />
    </>
  );
}
