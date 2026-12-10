import { ARTICLES } from "@/content/articles";
import { POSTS } from "@/content/posts";
import { SITE, siteUrl } from "@/content/site";

// RSS feed of the written articles and guides, for feed readers, search engines and AI agents.
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

export function GET() {
  const items = [
    ...ARTICLES.map((a) => ({ title: a.title, text: a.description, path: `/articles/${a.slug}`, date: a.date })),
    ...POSTS.map((p) => ({ title: p.title, text: p.summary, path: `/blog/${p.slug}`, date: "2026-12-03" })),
  ];
  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${esc(SITE.name)} blog</title>
<link>${siteUrl}/articles</link>
<atom:link href="${siteUrl}/feed.xml" rel="self" type="application/rss+xml"/>
<description>Order blocks, liquidity, market breadth and trading process for NSE F&amp;O traders. Education only.</description>
<language>en-in</language>
${items.map((i) => `<item><title>${esc(i.title)}</title><link>${siteUrl}${i.path}</link><guid>${siteUrl}${i.path}</guid><pubDate>${new Date(i.date).toUTCString()}</pubDate><description>${esc(i.text)}</description></item>`).join("\n")}
</channel>
</rss>`;
  return new Response(xml, { headers: { "content-type": "application/rss+xml; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
