import Link from "next/link";
import { notFound } from "next/navigation";
import AppBar from "@/components/AppBar";
import { PageTabs } from "@/components/Toolkit";
import { GROWTH } from "@/lib/kit";
import Doc from "@/components/Doc";
import ZoneDiagram from "@/components/ZoneDiagram";
import { POSTS } from "@/content/posts";
import { requireUser } from "@/lib/auth";

export async function generateMetadata({ params }: PageProps<"/app/guides/[slug]">) {
  const { slug } = await params;
  return { title: `${POSTS.find((p) => p.slug === slug)?.title ?? "Guide"} | OrderBlocks` };
}

export default async function Page({ params }: PageProps<"/app/guides/[slug]">) {
  const { slug } = await params;
  const user = await requireUser(`/app/guides/${slug}`);
  const i = POSTS.findIndex((p) => p.slug === slug);
  if (i < 0) notFound();
  const post = POSTS[i];
  const next = POSTS[(i + 1) % POSTS.length];
  return (
    <>
      <AppBar user={user} />
      <div className="pb-20 md:pb-0 md:pl-[64px]">
        <PageTabs title="Guides" heading={false} lead={["Guides", "/app/guides"]} tabs={GROWTH.flatMap(([, list]) => list)} href="/app/growth" downloads />
        <div className="mx-auto grid max-w-[1400px] gap-6 p-4 lg:grid-cols-[260px_minmax(0,1fr)]">
          <nav aria-label="Guides" className="lg:sticky lg:top-4 lg:self-start">
            <Link href="/app/guides" className="text-sm text-muted hover:text-ink">← All guides</Link>
            <ul className="mt-3 space-y-1 text-sm max-lg:hidden">
              {POSTS.map((p) => (
                <li key={p.slug}>
                  <Link
                    href={`/app/guides/${p.slug}`} aria-current={p.slug === slug ? "page" : undefined}
                    className="block rounded-lg px-3 py-2 text-ink/75 hover:bg-line/60 hover:text-ink aria-[current]:bg-accent/15 aria-[current]:text-accent"
                  >
                    {p.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div>
            <Doc eyebrow={post.topic} title={post.title} intro={post.summary} sections={post.sections}>
              {post.diagram && <div className="card mt-8 p-5"><ZoneDiagram /></div>}
            </Doc>
            <p className="mx-auto max-w-3xl px-6 pb-10 md:px-12">
              Next guide: <Link href={`/app/guides/${next.slug}`} className="font-medium underline underline-offset-4">{next.title}</Link>
            </p>
          </div>
        </div>
      </div>
    </>
  );
}
