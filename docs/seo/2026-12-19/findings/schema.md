# Schema and Images audit: https://www.orderblocks.in (2026-12-19)

Scope: /, /pricing, /about, /how-it-works, /blog, /blog/what-is-an-order-block, /testimonials, /contact. Raw HTML fetch (JSON-LD is server-rendered; no SPA shell). Source cross-checked in d:\Vishal\OrderBlock (read-only).

SCHEMA SCORE: 64/100
IMAGES SCORE: 70/100

## 1. Detection results

| Page | JSON-LD blocks | Types |
|---|---|---|
| / | 1 script (array of 4) | Organization, WebSite, SoftwareApplication (3 Offers), FAQPage (6 Q) |
| /pricing | 2 | BreadcrumbList, FAQPage (7 Q) |
| /about | 2 | BreadcrumbList, FAQPage (4 Q) |
| /how-it-works | 2 | BreadcrumbList, FAQPage (5 Q) |
| /blog | 2 | BreadcrumbList, FAQPage (4 Q) |
| /blog/what-is-an-order-block | 3 | Article, BreadcrumbList (3 levels), FAQPage (3 Q) |
| /testimonials | 2 | BreadcrumbList, FAQPage (4 Q) |
| /contact | 2 | BreadcrumbList, FAQPage (5 Q) |

No Microdata or RDFa anywhere. All @context values are https://schema.org, all URLs absolute, all JSON parses. Source: src/app/(site)/page.tsx, src/components/PageParts.tsx, src/app/(site)/blog/[slug]/page.tsx, src/app/(site)/articles/[slug]/page.tsx.

## 2. Validation results

| Block | Result | Notes |
|---|---|---|
| Organization (home) | PASS, thin | name/url/logo ok; `sameAs: []` empty; no contact/address |
| WebSite (home) | PASS, thin | no alternateName, no @id/publisher link |
| SoftwareApplication (home) | PASS syntax, NOT rich-result eligible | Google Software App rich result needs aggregateRating or review; none (correctly, no fake ratings). Offers incomplete |
| BreadcrumbList x7 | PASS | positions 1..n, absolute URLs |
| Article (blog post) | PASS with warnings | no datePublished, no image; author is Organization; dateModified identical across all guides |
| BlogPosting (/articles/*, sampled axisbank-order-blocks) | PASS | has datePublished; still no image, Org author |
| FAQPage x8 | Valid, no value | see F1 |

## 3. Findings

### Schema

**S1 [Info] FAQPage on every page (8 of 8 audited) has no Google SERP benefit.**
Evidence: FAQPage on /, /pricing, /about, /how-it-works, /blog, /blog/what-is-an-order-block, /testimonials, /contact. Google retired FAQ rich results for all sites on 2026-05-07. The code comment in src/components/PageParts.tsx line 18 ("so Google can show them in search results") and src/content/articles-more.ts line 154 ("FAQPage on every page with questions") are now stale. Not an error and not harmful; AI/GEO benefit is unconfirmed. Several are not real user questions (testimonials: "Who can write a review?", blog: "What is the difference between guides and the blog?") and about/contact FAQ text exposes a personal Gmail in markup.
Fix: Do not invest further. Keep the visible `<details>` UI (useful for people). Optionally drop the JSON-LD from PageParts.tsx `Faq` and the home page, and use page-type schema instead (AboutPage, ContactPage, CollectionPage, WebPage, see snippets). If any page becomes a genuine user Q&A thread, use QAPage.

**S2 [High] No Offer/product markup on /pricing, and home Offers are incomplete.**
Evidence: /pricing has only BreadcrumbList + FAQPage. Home SoftwareApplication offers list Starter Rs99, Pro monthly Rs499, Pro yearly Rs6999, but the pricing page also sells "Pro + Telegram" at Rs999/month (and "1 month or 1 year" for it) which is missing. Offers lack url, availability, priceValidUntil optional, and a yearly/monthly distinction.
Fix: Add SoftwareApplication (or a WebPage with mainEntity) on /pricing with all plans (snippet B3). Keep prices generated from the same settings source (`getSettings()`) so schema cannot drift from the page.

**S3 [High] SoftwareApplication not eligible for rich result (no rating/review).**
Evidence: home SoftwareApplication has no aggregateRating/review. /testimonials currently shows "no reviews yet" and the review table stores name + text only (no star rating).
Fix: Do not fabricate ratings. Do NOT add Review markup on /testimonials. Review rich results require reviewRating, and the current review system has no rating field. Later, if you add a 1-5 rating to the review form and have real, approved reviews, add AggregateRating to SoftwareApplication (not to Organization: Google ignores self-serving reviews on Organization/LocalBusiness). Existing state is clean: no review schema on self-testimonials, so no policy violation today.

**S4 [Medium] Article/BlogPosting missing datePublished (guides) and image; shared dateModified.**
Evidence: /blog/what-is-an-order-block Article has `dateModified: "2026-12-10"` only. The `UPDATED` constant in src/app/(site)/blog/[slug]/page.tsx is applied to every guide, so all guides claim the same modified date regardless of edits. No `image`, no `mainEntityOfPage`, publisher has no url. /articles/* BlogPosting has datePublished but also no image.
Fix: Add per-post datePublished and dateModified fields to src/content/posts.ts, add image (see Images I1), mainEntityOfPage, and use a Person author with a real byline for finance content (E-E-A-T on a YMYL topic). Snippet B4. Do not bump dateModified without content edits.

**S5 [Medium] Organization schema is thin and sameAs is empty.**
Evidence: `sameAs: []` (SOCIAL env vars unset, src/content/site.ts). No email, telephone, address, contactPoint, foundingDate, alternateName. Logo is /icon.svg, a 32x32 viewBox rounded-square mark; Google prefers a raster/square logo of at least 112x112 (SVG is accepted but a 512x512 PNG is safer for logo display).
Fix: Add contactPoint (+91 98055 59015, support), address (Mohali, Punjab, IN), alternateName "Order Blocks", sameAs only once real profiles exist (omit key instead of empty array), and a 512x512 PNG logo. Use the @graph/@id form (snippet B1) so Article.publisher and SoftwareApplication.publisher reference the same entity.

**S6 [Medium] Personal Gmail address inside FAQ schema and visible text.**
Evidence: /about FAQ answer: "Order Blocks, based in Mohali. You can reach us at vdvishalwebdev@gmail.com." Same address in /contact body. Also grievance officer shows "Private, Order Blocks, Mohali." (SITE.grievanceOfficer env value).
Fix: Business-domain mailbox (support@orderblocks.in) in markup and page. If .env fields stay "[business name]" style placeholders anywhere they would leak into schema; confirm env is set in production (currently live values are filled, so no placeholder found).

**S7 [Low] WebSite has no alternateName; no @id links; home has no WebPage type.**
Fix: add alternateName ["Order Blocks", "orderblocks.in"] (helps Google site-name), @id references. Do not add SearchAction (sitelinks search box retired).

**S8 [Low] Missing page-type schema on key pages.**
/about (AboutPage), /contact (ContactPage), /how-it-works (WebPage; HowTo is deprecated, do NOT use), /blog (CollectionPage/Blog with ItemList of guides), /articles (Blog). Optional, low SERP impact, but improves entity clarity. Snippets B5.

**S9 [Low] Deprecated types check.** None used: no HowTo, SpecialAnnouncement, CourseInfo, EstimatedSalary, LearningVideo. Pass.

**S10 [Low] Video not marked up.** Home hero plays /shots/dashboard.webm (5.4 MB). It is a silent UI loop, so VideoObject is optional; skip unless you add a narrated demo hosted on YouTube.

### Images (on audited pages)

Inventory: only the home page has `<img>` tags (7). /pricing, /about, /how-it-works, /blog, post, /testimonials, /contact have zero content images (inline SVG only). Home images are all next/image (WebP served via /_next/image, srcset present, lazy except hero).

**I1 [High] OG/Twitter image is an unbranded 1600x900 dashboard screenshot, 693 KB, with stale date.**
Evidence: src/app/opengraph-image.png is byte-identical to public/shots/dashboard.png (693,022 bytes, 1600x900). Image shows "Market closed, last candle 4 Dec 15:25" and no logo/headline/title. Same image on every page including blog posts. WhatsApp (key channel in India) often drops link previews for images above ~300 KB; Twitter/X and Facebook accept it but a dense screenshot is unreadable at card size.
Fix: Design a 1200x630 branded card (logo, headline, 1 line value prop), PNG/JPEG under 300 KB (aim 80-150 KB). Make per-article OG images (generate with opengraph-image.tsx per slug or a title-on-template). Declared sizes (1600x900) match the file, but 1200x630 is the safe standard (1.91:1).

**I2 [Medium] No og:image:alt / twitter:image:alt; no twitter-image file.**
Evidence: meta tags list og:image, width, height, type=website, twitter:card=summary_large_image, twitter:image, but no alt. /twitter-image.png and /apple-icon.png return 404 (falls back to OG image, which is fine).
Fix: add `alt` to the images entry in SHARE (src/content/site.ts) and in the layout's openGraph. Add apple-icon.png (180x180) for iOS home-screen.

**I3 [Medium] og:url missing on /testimonials and /contact; og:image URL has cache-bust query on those two.**
Evidence: those pages' metadata (testimonials/page.tsx, contact/page.tsx) define no openGraph, so they inherit layout openGraph (no url) and the hashed file-convention image URL `opengraph-image.png?opengraph-image.30ab_i6gw6gp3.png`. Other pages use SHARE with `/opengraph-image.png`.
Fix: spread `...SHARE` and set `url` in both pages so all 8 pages are uniform.

**I4 [Low] Static asset caching.**
Evidence: /opengraph-image.png, /shots/*.png and /icon.svg return `Cache-Control: public, max-age=0, must-revalidate`. Optimized /_next/image responses are cached per default TTL. No `images` config in next.config.ts (no formats/minimumCacheTTL tuning).
Fix: set `images.minimumCacheTTL` (e.g. 31536000 for versioned shots) and add `headers()` for /shots/* with long max-age, or rename files with hash when changed. Add `images.formats: ['image/avif','image/webp']` (AVIF can cut 20-30%).

**I5 [Low] Oversized source files in /public/shots (served optimized, so impact is bandwidth/build only).**
Evidence: dashboard.png 693 KB, map.png 526 KB, board.png 465 KB, chart.png 115 KB, person.png 641 KB (900x759), dashboard.webm 5.4 MB. Optimized output observed: dashboard w=1080 72 KB WebP, w=1920 133 KB; board w=640 58 KB; chart w=640 30 KB; person w=1080 47 KB. Home loads the 5.4 MB webm; verify it is lazy/preload=none and compress to under 2 MB (or serve a ~1 MB mp4/webm at 960px).
Fix: convert sources to WebP/AVIF or smaller PNG (pngquant), recompress the video.

**I6 [Low] person.png img: alt="" and eager; its default `src` fallback is w=3840.**
Evidence: Desk.tsx hero person image is decorative (alt="" is correct) but has `loading="eager"` while below the LCP image, and the srcset list reaches 3840w for a 900px source. Fix: drop loading="eager" (or set `priority` only for the dashboard poster) and add `quality`/`sizes` is already set; no alt change needed.

**I7 [Low] Alt text quality.**
Evidence: all 7 home images have alt (6 descriptive, 1 intentional empty). The hero poster alt "The OrderBlocks dashboard in use" is generic; chart/board alts repeat across Desk and Phone components with slightly different wording (e.g. "Stock chart with shaded demand and supply zones" vs "A chart with order-block zones"). Missing alt: 0. Fix: optional; make hero alt specific ("OrderBlocks scanner showing strongest NSE F&O stocks and sector map").

## 4. Missing opportunities (priority order)

1. Complete Organization + WebSite @graph (B1)
2. SoftwareApplication with all 4 plans on /pricing (B3) and fix home offers (B2)
3. Article/BlogPosting with datePublished, image, Person author, mainEntityOfPage (B4)
4. Branded, light OG images per page and per article (I1)
5. AboutPage/ContactPage/CollectionPage typing (B5)
6. AggregateRating/Review only after real ratings exist (S3)

## 5. Ready-to-use JSON-LD

### B1. Home: Organization + WebSite + WebPage (replace separate blocks; keep SoftwareApplication in same @graph)
```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://www.orderblocks.in/#org",
      "name": "OrderBlocks",
      "alternateName": "Order Blocks",
      "url": "https://www.orderblocks.in",
      "logo": { "@type": "ImageObject", "url": "https://www.orderblocks.in/logo-512.png", "width": 512, "height": 512 },
      "email": "support@orderblocks.in",
      "telephone": "+91-98055-59015",
      "address": { "@type": "PostalAddress", "addressLocality": "Mohali", "addressRegion": "Punjab", "addressCountry": "IN" },
      "contactPoint": [{ "@type": "ContactPoint", "contactType": "customer support", "email": "support@orderblocks.in", "telephone": "+91-98055-59015", "areaServed": "IN", "availableLanguage": ["en"] }]
    },
    {
      "@type": "WebSite",
      "@id": "https://www.orderblocks.in/#website",
      "name": "OrderBlocks",
      "alternateName": ["Order Blocks", "orderblocks.in"],
      "url": "https://www.orderblocks.in",
      "inLanguage": "en-IN",
      "publisher": { "@id": "https://www.orderblocks.in/#org" }
    }
  ]
}
```
Add `sameAs` to Organization only when real profile URLs exist. The logo-512.png file does not exist yet; create it (square, 512x512).

### B2. Home SoftwareApplication (fixed offers, includes Pro + Telegram)
```json
{
  "@context": "https://schema.org",
  "@type": "SoftwareApplication",
  "@id": "https://www.orderblocks.in/#app",
  "name": "OrderBlocks",
  "url": "https://www.orderblocks.in",
  "applicationCategory": "FinanceApplication",
  "operatingSystem": "Web",
  "inLanguage": "en-IN",
  "description": "Scans 218 NSE F&O stocks for order block zones and liquidity sweeps. Analysis only, not investment advice.",
  "publisher": { "@id": "https://www.orderblocks.in/#org" },
  "offers": [
    { "@type": "Offer", "name": "Starter, 7 days", "price": "99", "priceCurrency": "INR", "url": "https://www.orderblocks.in/pricing", "availability": "https://schema.org/InStock" },
    { "@type": "Offer", "name": "Pro, monthly", "price": "499", "priceCurrency": "INR", "url": "https://www.orderblocks.in/pricing", "availability": "https://schema.org/InStock" },
    { "@type": "Offer", "name": "Pro, yearly", "price": "6999", "priceCurrency": "INR", "url": "https://www.orderblocks.in/pricing", "availability": "https://schema.org/InStock" },
    { "@type": "Offer", "name": "Pro + Telegram, monthly", "price": "999", "priceCurrency": "INR", "url": "https://www.orderblocks.in/pricing", "availability": "https://schema.org/InStock" }
  ]
}
```
Generate the values from `getSettings()` (add a telegram price there if it exists) so schema and page stay in sync. Do not add aggregateRating.

### B3. /pricing: WebPage + SoftwareApplication (use same offers as B2)
```json
{
  "@context": "https://schema.org",
  "@type": "WebPage",
  "@id": "https://www.orderblocks.in/pricing#webpage",
  "url": "https://www.orderblocks.in/pricing",
  "name": "Pricing: Order Block Scanner Plans",
  "isPartOf": { "@id": "https://www.orderblocks.in/#website" },
  "about": { "@id": "https://www.orderblocks.in/#app" },
  "mainEntity": {
    "@type": "SoftwareApplication",
    "@id": "https://www.orderblocks.in/#app",
    "name": "OrderBlocks",
    "applicationCategory": "FinanceApplication",
    "operatingSystem": "Web",
    "offers": [
      { "@type": "Offer", "name": "Starter, 7 days", "price": "99", "priceCurrency": "INR", "url": "https://www.orderblocks.in/pricing", "availability": "https://schema.org/InStock" },
      { "@type": "Offer", "name": "Pro, monthly", "price": "499", "priceCurrency": "INR", "url": "https://www.orderblocks.in/pricing", "availability": "https://schema.org/InStock" },
      { "@type": "Offer", "name": "Pro, yearly", "price": "6999", "priceCurrency": "INR", "url": "https://www.orderblocks.in/pricing", "availability": "https://schema.org/InStock" },
      { "@type": "Offer", "name": "Pro + Telegram, monthly", "price": "999", "priceCurrency": "INR", "url": "https://www.orderblocks.in/pricing", "availability": "https://schema.org/InStock" }
    ]
  }
}
```

### B4. Blog post (guides at /blog/*, and swap type to BlogPosting for /articles/*)
```json
{
  "@context": "https://schema.org",
  "@type": "BlogPosting",
  "@id": "https://www.orderblocks.in/blog/what-is-an-order-block#article",
  "mainEntityOfPage": { "@type": "WebPage", "@id": "https://www.orderblocks.in/blog/what-is-an-order-block" },
  "headline": "What is an order block?",
  "description": "The candle behind a strong move, why traders watch it, and when it stops counting.",
  "image": ["https://www.orderblocks.in/blog/what-is-an-order-block/opengraph-image"],
  "datePublished": "2026-12-03T09:00:00+05:30",
  "dateModified": "2026-12-10T09:00:00+05:30",
  "inLanguage": "en-IN",
  "author": { "@type": "Person", "name": "Author Full Name", "url": "https://www.orderblocks.in/about" },
  "publisher": { "@id": "https://www.orderblocks.in/#org" }
}
```
Replace "Author Full Name" and the datePublished value with real data; do not ship placeholder text. datePublished must be the real first-publish date per post, not the shared UPDATED constant.

### B5. Page types
About:
```json
{ "@context": "https://schema.org", "@type": "AboutPage", "url": "https://www.orderblocks.in/about", "name": "About OrderBlocks", "isPartOf": { "@id": "https://www.orderblocks.in/#website" }, "about": { "@id": "https://www.orderblocks.in/#org" } }
```
Contact:
```json
{ "@context": "https://schema.org", "@type": "ContactPage", "url": "https://www.orderblocks.in/contact", "name": "Contact OrderBlocks", "isPartOf": { "@id": "https://www.orderblocks.in/#website" }, "mainEntity": { "@id": "https://www.orderblocks.in/#org" } }
```
Guides index (/blog):
```json
{ "@context": "https://schema.org", "@type": "CollectionPage", "url": "https://www.orderblocks.in/blog", "name": "Order Block Guides", "isPartOf": { "@id": "https://www.orderblocks.in/#website" }, "mainEntity": { "@type": "ItemList", "itemListElement": [
  { "@type": "ListItem", "position": 1, "url": "https://www.orderblocks.in/blog/what-is-an-order-block" },
  { "@type": "ListItem", "position": 2, "url": "https://www.orderblocks.in/blog/what-liquidity-means" }
] } }
```
(Generate the full ItemList from POSTS.)

## 6. Score rationale

Schema 64: foundations present and valid (Organization, WebSite, SoftwareApplication, BreadcrumbList on 7 pages, Article), no deprecated or policy-violating types, no review misuse, all absolute URLs/ISO dates (+). Minus for: no pricing-page offers and missing Pro + Telegram offer, empty sameAs and thin Organization, Article without datePublished/image and with Org author on YMYL topic, shared dateModified, personal Gmail in markup, FAQPage everywhere with no remaining SERP value.

Images 70: all content images have alt, WebP via next/image, explicit width/height, correct LCP eager and others lazy, OG and Twitter card tags on every page with dimensions. Minus for: 693 KB unbranded stale OG screenshot reused on all pages (incl. articles), no og:image alt, og:url missing on 2 pages, no cache headers on static images, no apple-icon/twitter-image, large source assets and 5.4 MB webm.
