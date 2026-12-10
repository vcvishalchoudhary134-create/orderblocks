import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ArticleList from "@/components/ArticleList";
import { pageCount } from "@/content/articles";

// Page 1 lives at /articles; these are pages 2 onwards.
export const generateStaticParams = () => Array.from({ length: pageCount() - 1 }, (_, i) => ({ n: String(i + 2) }));
export const dynamicParams = false;

export async function generateMetadata({ params }: PageProps<"/articles/page/[n]">): Promise<Metadata> {
  const { n } = await params;
  const title = `Blog, page ${n} of ${pageCount()} | OrderBlocks`;
  return { title, description: `Articles and stock pages from the OrderBlocks blog, page ${n}.`, alternates: { canonical: `/articles/page/${n}` } };
}

export default async function Page({ params }: PageProps<"/articles/page/[n]">) {
  const page = Number((await params).n);
  if (!Number.isInteger(page) || page < 2 || page > pageCount()) notFound();
  return <ArticleList page={page} />;
}
