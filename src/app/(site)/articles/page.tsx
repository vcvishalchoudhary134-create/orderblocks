import { SHARE } from "@/content/site";
import type { Metadata } from "next";
import ArticleList from "@/components/ArticleList";

const title = "Blog: Order Blocks, Liquidity and NSE Stocks | OrderBlocks";
const description = "In-depth articles on order blocks, liquidity sweeps, market breadth and trading process, honest tool comparisons, and a page for every NSE F&O stock we scan. Education only.";

export const metadata: Metadata = { title, description, alternates: { canonical: "/articles" }, openGraph: { ...SHARE, title, description, url: "/articles" } };

export default function Page() {
  return <ArticleList page={1} />;
}
