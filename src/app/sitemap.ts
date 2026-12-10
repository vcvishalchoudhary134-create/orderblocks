import type { MetadataRoute } from "next";
import { POSTS } from "@/content/posts";
import { siteUrl } from "@/content/site";

const PAGES = ["", "/scanner", "/order-block-charts", "/strength-board", "/market-map", "/how-it-works", "/trading-journal", "/pricing", "/about", "/contact", "/blog", "/updates", "/testimonials", "/register", "/login", "/terms", "/privacy", "/refund-policy", "/disclaimer", "/disclosures"];

export default function sitemap(): MetadataRoute.Sitemap {
  return [...PAGES, ...POSTS.map((p) => `/blog/${p.slug}`)].map((path) => ({ url: siteUrl + path }));
}
