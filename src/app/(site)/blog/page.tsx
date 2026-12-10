import Link from "next/link";
import { TradingDay } from "@/components/MoreSections";
import { POSTS } from "@/content/posts";

export const metadata = { title: "Guides | OrderBlocks" };

export default function Page() {
  return (
    <>
    <div className="mx-auto max-w-[1280px] px-6 md:px-12 py-14">
      <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-accent">Learn</p>
      <h1 className="font-serif text-5xl font-bold tracking-tight md:text-6xl">Guides</h1>
      <p className="mt-5 text-xl text-ink/75">Order blocks, liquidity and a routine for reading the market.</p>
      <ul className="mt-10 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
        {POSTS.map((p) => (
          <li key={p.slug}>
            <Link href={`/blog/${p.slug}`} className="card group flex h-full flex-col p-6 transition-colors hover:border-accent/60">
              <span className="w-fit rounded-full bg-accent/15 px-2.5 py-0.5 text-xs text-accent">{p.topic}</span>
              <span className="mt-4 text-xl font-semibold underline-offset-4 group-hover:underline">{p.title}</span>
              <span className="mt-2 text-muted">{p.summary}</span>
              <span className="mt-auto pt-5 text-sm text-accent">Read the guide</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
    <TradingDay />
    </>
  );
}
