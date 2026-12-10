import Link from "next/link";
import AppBar from "@/components/AppBar";
import { PageTabs } from "@/components/Toolkit";
import { GROWTH } from "@/lib/kit";
import { POSTS } from "@/content/posts";
import { requireUser } from "@/lib/auth";

export const metadata = { title: "Guides | OrderBlocks" };

// The same guides as /blog, inside the app, so members can read them without leaving the dashboard.
export default async function Page() {
  const user = await requireUser("/app/guides");
  return (
    <>
      <AppBar user={user} />
      <div className="pb-20 md:pb-0 md:pl-[64px]">
        <PageTabs title="Guides" heading={false} lead={["Guides", "/app/guides"]} tabs={GROWTH.flatMap(([, list]) => list)} href="/app/growth" downloads />
        <main className="mx-auto max-w-[1400px] p-4">
        <h1 className="text-2xl font-semibold">Guides</h1>
        <p className="mt-1 text-sm text-muted">Order blocks, liquidity and a routine for reading the market.</p>
        <ul className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {POSTS.map((p) => (
            <li key={p.slug}>
              <Link href={`/app/guides/${p.slug}`} className="card group flex h-full flex-col p-5 transition-colors hover:border-accent/60">
                <span className="w-fit rounded-full bg-accent/15 px-2.5 py-0.5 text-xs text-accent">{p.topic}</span>
                <span className="mt-3 text-lg font-semibold underline-offset-4 group-hover:underline">{p.title}</span>
                <span className="mt-1.5 text-sm text-muted">{p.summary}</span>
                <span className="mt-auto pt-4 text-sm text-accent">Read the guide</span>
              </Link>
            </li>
          ))}
        </ul>
      </main></div>
    </>
  );
}
