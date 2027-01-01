import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Doc from "@/components/Doc";
import { PageEnd } from "@/components/PageParts";
import ZoneDiagram from "@/components/ZoneDiagram";
import { POSTS, POST_MORE } from "@/content/posts";
import { SITE, siteUrl, SHARE } from "@/content/site";

export const generateStaticParams = () => POSTS.map(({ slug }) => ({ slug }));
export const dynamicParams = false;

// When the guides were last checked. Change it when a guide is edited.
const CHECKED = "2026-12-10";

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const post = POSTS.find((p) => p.slug === slug);
  const title = `${post?.seoTitle ?? post?.title} | OrderBlocks`;
  return { title, description: post?.description, alternates: { canonical: `/blog/${slug}` }, openGraph: { ...SHARE, title, description: post?.description, url: `/blog/${slug}`, type: "article" } };
}

const anchor = (heading: string) => heading.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

export default async function Page({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const i = POSTS.findIndex((p) => p.slug === slug);
  if (i < 0) notFound();
  const post = POSTS[i];
  const more = POST_MORE[post.slug];
  const next = POSTS[(i + 1) % POSTS.length];
  const path = `/blog/${post.slug}`;
  const updated = post.updated ?? CHECKED;
  const article = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: post.title,
    description: post.summary,
    url: `${siteUrl}${path}`,
    dateModified: updated,
    author: { "@type": "Organization", name: SITE.name, url: siteUrl },
    publisher: { "@type": "Organization", name: SITE.name, logo: { "@type": "ImageObject", url: `${siteUrl}/icon.svg` } },
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(article).replace(/</g, "\\u003c") }} />
      <Doc eyebrow={post.topic} title={post.title} intro={post.summary} note={`Updated ${new Date(updated).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })} · ${SITE.name} guides`} sections={post.sections} anchors>
        <div className="card mt-8 p-6">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-accent">Key takeaways</p>
          <ul className="mt-3 space-y-2">
            {more.takeaways.map((t) => <li key={t} className="flex gap-3 text-lg leading-relaxed"><span aria-hidden className="text-accent">✓</span>{t}</li>)}
          </ul>
        </div>
        <nav aria-label="In this guide" className="mt-6">
          <p className="text-sm text-muted">In this guide</p>
          <ol className="mt-2 flex flex-wrap gap-2">
            {post.sections.map(([h]) => <li key={h}><a href={`#${anchor(h)}`} className="inline-block rounded-full border border-line px-3 py-1 text-sm hover:border-accent/60">{h}</a></li>)}
          </ol>
        </nav>
        {post.diagram && <div className="card mt-8 p-5"><ZoneDiagram /></div>}
      </Doc>
      <div className="mx-auto mb-16 max-w-3xl px-6 md:px-12">
        <div className="card flex flex-wrap items-center justify-between gap-4 p-6">
          <p className="text-lg">See it on a live chart: zones are drawn on every F&amp;O stock.</p>
          <Link href="/order-block-charts" className="btn px-5 py-2.5">Open order block charts</Link>
        </div>
        <p className="mt-6">
          Next guide: <Link href={`/blog/${next.slug}`} className="font-medium underline underline-offset-4">{next.title}</Link>
        </p>
      </div>
      <PageEnd path={path} name={post.title} trail={[["Guides", "/blog"]]} faq={more.faq} related={more.related} />
    </>
  );
}
