import Link from "next/link";
import { notFound } from "next/navigation";
import Doc from "@/components/Doc";
import MoreSections from "@/components/MoreSections";
import ZoneDiagram from "@/components/ZoneDiagram";
import { POSTS } from "@/content/posts";

export const generateStaticParams = () => POSTS.map(({ slug }) => ({ slug }));
export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const post = POSTS.find((p) => p.slug === slug);
  return { title: `${post?.title} | OrderBlocks`, description: post?.summary };
}

export default async function Page({ params }: PageProps<"/blog/[slug]">) {
  const { slug } = await params;
  const i = POSTS.findIndex((p) => p.slug === slug);
  if (i < 0) notFound();
  const post = POSTS[i];
  const next = POSTS[(i + 1) % POSTS.length];
  return (
    <>
      <Doc eyebrow={post.topic} title={post.title} intro={post.summary} sections={post.sections}>
        {post.diagram && <div className="card mt-8 p-5"><ZoneDiagram /></div>}
      </Doc>
      <p className="mx-auto max-w-3xl px-6 md:px-12">
        Next guide: <Link href={`/blog/${next.slug}`} className="font-medium underline underline-offset-4">{next.title}</Link>
      </p>
      <MoreSections />
    </>
  );
}
