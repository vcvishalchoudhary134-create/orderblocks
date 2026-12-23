# Performance audit: https://www.orderblocks.in (2026-12-19)
Source: PSI API v5 (Lighthouse 13.8.0, LAB data, mobile + desktop) plus curl header/HTML inspection. CrUX field data unavailable: CrUX API returned 403 (API not enabled for the key) and PSI field_metrics were empty. INP cannot be measured in lab; TBT used as proxy.

Performance score estimate: 97/100 (Lighthouse perf: mobile 98/98/100/99, desktop 100 on all four).

| Page | Mobile perf | LCP | FCP | TBT | CLS | Desktop perf / LCP | Transfer |
|---|---|---|---|---|---|---|---|
| / | 98 | 2.2s | 1.1s | 0ms | 0 | 100 / 0.5s | 531 KiB |
| /pricing | 98 | 2.3s | 1.1s | 10ms | 0 | 100 / 0.5s | 292 KiB |
| /scanner | 100 | 1.9s | 1.1s | 10ms | 0 | 100 / 0.4s | 331 KiB |
| /blog/what-is-an-order-block | 99 | 2.3s | 1.1s | 0ms | 0 | 100 / 0.3s | 269 KiB |

Accessibility, Best Practices and SEO were 100 on all pages in PSI.
TTFB (curl, one location, incl. DNS+TLS): 0.20-0.25s on all four; x-vercel-cache HIT, static prerender, brotli. Good (<0.8s).
All Core Web Vitals lab values pass (LCP <=2.5s, TBT ~0 so INP risk low, CLS 0).

## Findings
1. LOW-MEDIUM: Mobile LCP 2.2-2.3s is within ~0.2-0.3s of the 2.5s limit (lab, simulated slow 4G). Real field users on slow networks could tip over.
   - Evidence: home hero LCP image is /shots/dashboard.png via /_next/image (preloaded, fetchPriority=high). Also preloads /shots/person.png (eager, no fetchPriority=low). Two image preloads compete for bandwidth on mobile. Pricing/blog LCP is text (2.3s) so is gated by CSS+JS+font chain, FCP 1.1s.
   - Fix: on home, remove the person.png preload (or set fetchPriority="low"/hide on mobile); keep only the LCP image preloaded. Add preconnect not needed (same origin). Consider AVIF in next.config images.formats ['image/avif','image/webp']. Reduce hero image variant sizes with a tighter `sizes`.
2. LOW: Home page weight 531 KiB vs 269-331 KiB elsewhere, driven by hero images (dashboard webp ~48-72KB, person ~42KB) plus 2 woff2 fonts and ~215KB brotli JS. Source PNGs are heavy (dashboard.png 693KB, person.png 641KB, board.png 465KB, chart.png 115KB; app-scanner.jpg 242KB), which slows cold image-optimizer generation and wastes bytes if ever linked directly.
   - Fix: re-export sources as optimized JPG/WebP/AVIF (<150KB), or keep PNG only for transparent person.png at lower res (max 900px wide already declared).
3. LOW: Unused JavaScript ~28-30 KiB per page (Lighthouse est. savings 150ms on /pricing and blog mobile). Shared chunks: 37_cafybsuvij.js 73.7KB br, 0c0hxoamwjsbw.js 41.3KB br, 34p6m2u30t3ha.js 38.6KB br (likely React/Next runtime). Total ~215-221KB br per page, 10 script tags, identical across pages.
   - Fix: audit client components ("use client") on marketing pages (header dropdown, auth menu); lazy-load via next/dynamic; run `next experimental-analyze` / bundle analyzer. Do not expect big wins; framework baseline dominates.
4. LOW: Cache headers. /shots/*.png and /_next/image responses are `public, max-age=0, must-revalidate` (revalidated every repeat view; /_next/image showed X-Vercel-Cache MISS on first request). HTML also max-age=0 (normal on Vercel, edge-cached HIT, Age up to 28764s).
   - Fix: add headers() in next.config for /shots/:path* with `public, max-age=31536000, immutable` (or fingerprint filenames); set images.minimumCacheTTL (e.g. 31536000) if screenshots rarely change. Hashed /_next/static assets already immutable 1 year (good).
5. LOW/INFO: Home HTML is 212KB raw / 25KB brotli (inlined RSC payload, long srcset strings listing up to w=3840 for each image). Trim images.deviceSizes/imageSizes in next.config to reduce markup and cold variants.
6. INFO (good): No third-party scripts (only external URLs in HTML are schema.org JSON-LD and wa.me link). Fonts are self-hosted woff2 (2 files, preloaded, next/font). Only 2 CSS files (21KB br total, render-blocking but tiny; FCP 1.1s mobile). CLS 0 everywhere; images have width/height. Hero image eager+high priority, below-fold images lazy. HTTP/2+ brotli, HSTS on.

## Not measured / caveats
- Field (CrUX) data: unavailable (403; may also be insufficient traffic for a new site). Enable the Chrome UX Report API on the key and re-check with crux_history.py.
- INP: no lab measure; TBT 0-20ms suggests low risk on marketing pages. The logged-in scanner app (charts, live data) was NOT audited; /scanner here is the public marketing page.
- Lab runs are single runs; mobile LCP variance of +-0.2s is normal.
