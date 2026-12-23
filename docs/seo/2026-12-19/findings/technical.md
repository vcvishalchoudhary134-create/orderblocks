# orderblocks.in technical audit (PARTIAL, 2026-12-19)
- Sitemap valid urlset, 280 URLs (22 core, 8 /blog, 18 editorial + 219 stock /articles/*-order-blocks, 11 /articles/page/N), no lastmod.
- 45 pages fetched: all 200, viewport OK, lang=en, titles unique, canonicals present except /login /register /terms /privacy /refund-policy /disclaimer /disclosures.
- /login /register: indexable, in sitemap, no canonical, description = homepage default (also 6 legal pages).
- Missing security headers: CSP, X-Frame-Options, X-Content-Type-Options, Referrer-Policy, Permissions-Policy (only HSTS). next.config.ts has no headers().
- 404 returns real 404 + noindex, but title is homepage default.
- Pagination depth: /articles/page/N only links first/prev/next/last -> stock pages up to ~8 clicks deep.
(complete report in final message)
