import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Doc from "@/components/Doc";
import { PageEnd } from "@/components/PageParts";
import { allArticles, longDate, readMins } from "@/content/articles";
import { anchor, pageTitle, SITE, siteUrl, SHARE } from "@/content/site";

export const generateStaticParams = () => allArticles().map(({ slug }) => ({ slug }));
export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps<"/articles/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const a = allArticles().find((x) => x.slug === slug);
  const title = pageTitle(a?.seoTitle ?? a?.title ?? "");
  return { title, description: a?.description, alternates: { canonical: `/articles/${slug}` }, openGraph: { ...SHARE, title, description: a?.description, url: `/articles/${slug}`, type: "article" } };
}

export default async function Page({ params }: PageProps<"/articles/[slug]">) {
  const { slug } = await params;
  const list = allArticles();
  const i = list.findIndex((x) => x.slug === slug);
  if (i < 0) notFound();
  const a = list[i];
  const next = list[(i + 1) % list.length];
  const path = `/articles/${a.slug}`;
  const schema = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: a.title,
    description: a.description,
    url: `${siteUrl}${path}`,
    datePublished: a.date,
    dateModified: a.updated ?? a.date,
    inLanguage: a.lang ?? "en-IN",
    author: { "@type": "Organization", name: SITE.name, url: siteUrl },
    publisher: { "@type": "Organization", name: SITE.name, logo: { "@type": "ImageObject", url: `${siteUrl}/icon.svg` } },
  };
  const hindi = a.lang === "hi";
  return (
    <div lang={a.lang}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
      <Doc eyebrow={a.topic} title={a.title} intro={a.description} note={`${a.updated ? `Updated ${longDate(a.updated)}` : longDate(a.date)} · ${readMins(a)} min read · ${SITE.name} blog`} sections={a.sections} anchors>
        <div className="card mt-8 p-6">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-accent">{hindi ? "मुख्य बातें" : "Key takeaways"}</p>
          <ul className="mt-3 space-y-2">
            {a.takeaways.map((t) => <li key={t} className="flex gap-3 text-lg leading-relaxed"><span aria-hidden className="text-accent">✓</span>{t}</li>)}
          </ul>
        </div>
        <nav aria-label="In this article" className="mt-6">
          <p className="text-sm text-muted">{hindi ? "इस लेख में" : "In this article"}</p>
          <ol className="mt-2 flex flex-wrap gap-2">
            {a.sections.map(([h]) => <li key={h}><a href={`#${anchor(h)}`} className="inline-block rounded-full border border-line px-3 py-1 text-sm hover:border-accent/60">{h}</a></li>)}
          </ol>
        </nav>
      </Doc>
      <div className="mx-auto mb-16 max-w-3xl px-6 md:px-12">
        <div className="card flex flex-wrap items-center justify-between gap-4 p-6">
          <p className="text-lg">See zones, liquidity and breadth live on every F&amp;O stock.</p>
          <Link href="/scanner" className="btn px-5 py-2.5">Open the live scanner</Link>
        </div>
        <p className="mt-6">
          Next article: <Link href={`/articles/${next.slug}`} className="font-medium underline underline-offset-4">{next.title}</Link>
        </p>
      </div>
      <PageEnd path={path} name={a.title} trail={[["Blog", "/articles"]]} faq={a.faq} related={a.related} />
    </div>
  );
}
