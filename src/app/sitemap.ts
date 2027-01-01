import { allArticles, pageCount } from "@/content/articles";
import type { MetadataRoute } from "next";
import { POSTS } from "@/content/posts";
import { siteUrl } from "@/content/site";

// Sign-in and sign-up pages are left out: they are not answers to a search.
const PAGES = ["", "/scanner", "/order-block-charts", "/strength-board", "/market-map", "/how-it-works", "/trading-journal", "/pricing", "/about", "/contact", "/blog", "/articles", "/updates", "/testimonials", "/terms", "/privacy", "/refund-policy", "/disclaimer", "/disclosures", "/cookie-policy"];

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...PAGES.map((path) => ({ url: siteUrl + path })),
    ...POSTS.map((p) => ({ url: `${siteUrl}/blog/${p.slug}`, ...(p.updated && { lastModified: p.updated }) })),
    // Articles carry their own date, so search engines can tell when one changes.
    ...allArticles().map((a) => ({ url: `${siteUrl}/articles/${a.slug}`, lastModified: a.updated ?? a.date })),
    ...Array.from({ length: pageCount() - 1 }, (_, i) => ({ url: `${siteUrl}/articles/page/${i + 2}` })),
  ];
}
