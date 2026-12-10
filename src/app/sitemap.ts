import { allArticles, pageCount } from "@/content/articles";
import type { MetadataRoute } from "next";
import { POSTS } from "@/content/posts";
import { siteUrl } from "@/content/site";

const PAGES = ["", "/scanner", "/order-block-charts", "/strength-board", "/market-map", "/how-it-works", "/trading-journal", "/pricing", "/about", "/contact", "/blog", "/articles", "/updates", "/testimonials", "/register", "/login", "/terms", "/privacy", "/refund-policy", "/disclaimer", "/disclosures", "/cookie-policy"];

export default function sitemap(): MetadataRoute.Sitemap {
  return [...PAGES, ...POSTS.map((p) => `/blog/${p.slug}`), ...allArticles().map((a) => `/articles/${a.slug}`), ...Array.from({ length: pageCount() - 1 }, (_, i) => `/articles/page/${i + 2}`)].map((path) => ({ url: siteUrl + path }));
}
