import { ARTICLES } from "@/content/articles";
import { stockArticles } from "@/content/stock-articles";
import { FEATURE_PAGES } from "@/content/features";
import { POSTS } from "@/content/posts";
import { SITE, STOCK_COUNT, siteUrl } from "@/content/site";

// /llms.txt: a short plain-text summary of the site for AI tools, with links to the main pages.
export function GET() {
  const text = `# ${SITE.name}

> ${SITE.name} scans ${STOCK_COUNT} NSE F&O stocks through the trading day for order block (supply and demand) zones and liquidity sweeps, and ranks the strongest intraday movers on each side. It is analysis only: no buy or sell calls, no orders, no broker login.

## Features
${FEATURE_PAGES.map((f) => `- [${f.menu}](${siteUrl}/${f.slug}): ${f.description}`).join("\n")}
- [How a zone is found](${siteUrl}/how-it-works)
- [Pricing](${siteUrl}/pricing)

## Guides
${POSTS.map((p) => `- [${p.title}](${siteUrl}/blog/${p.slug})`).join("\n")}

## Blog
${ARTICLES.map((a) => `- [${a.title}](${siteUrl}/articles/${a.slug}): ${a.description}`).join("\n")}

## Stock pages
One page per scanned stock: how its zones are drawn and how to read it with its sector. RSS feed of all articles: ${siteUrl}/feed.xml
${stockArticles().map((a) => `- [${a.title.split(":")[0]}](${siteUrl}/articles/${a.slug})`).join("\n")}

## Company
- [About](${siteUrl}/about)
- [Contact](${siteUrl}/contact)
- [Disclosures](${siteUrl}/disclosures)
- [Terms](${siteUrl}/terms)
- [Privacy](${siteUrl}/privacy)
`;
  return new Response(text, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
