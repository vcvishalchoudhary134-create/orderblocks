# SEO audit: orderblocks.in, 19 December 2026

**Overall SEO health: 68 / 100.** This was measured on the live site before the fixes listed below were deployed.

| Area | Weight | Score |
|---|---|---|
| Technical SEO | 22% | 80 |
| Content quality | 23% | 42 |
| On-page SEO | 20% | 76 |
| Schema | 10% | 64 |
| Performance (lab, mobile) | 10% | 97 |
| AI search readiness | 10% | 56 |
| Images | 5% | 70 |

The score history is kept in [../scores.csv](../scores.csv). Add one row per audit.

## Google Search Console, 20 Sep to 16 Dec 2026

- **Totals:** 168 clicks, 7,168 impressions, 2.34% CTR, average position 5.7.
- **Audience:** 98% India. Mobile has 80% of impressions.
- **Brand searches:** about 4,000 impressions are lookups for a competitor, order-block.com ("order block .com", "orderblock com", "order-block.com"). orderblocks.in shows at position 5 to 6 for them, but they are not its clicks to win. Don't target that brand name.
- **Topic searches:** "order block scanner", "order block screener" and "order block nifty" each get fewer than 20 impressions.
- **Indexing:** 11 of 12 key URLs are indexed. /articles/smart-money-concepts-explained is not.
- **Sitemap:** processed with 0 errors.

The raw data is in gsc_page.json, gsc_query.json, gsc_country.json and gsc_device.json. The per-area findings are in [findings/](findings/).

## Fixed in code on 2026-12-19 (not yet deployed at time of audit)

- Legal pages (terms, privacy, refunds, disclaimer, disclosures) have their own description and canonical, and clearer titles.
- /login and /register:
  - removed from the sitemap;
  - noindex, follow;
  - have their own description.
- Password pages are noindex.
- /app is noindex.
- /testimonials:
  - stays noindex until it has 3 approved reviews;
  - share tags added;
  - wording no longer contradicts /disclosures.
- /contact has share tags (og:url) and a descriptive title.
- The 404 page has its own title.
- Each of the 8 guides has a search description of about 150 characters that includes the search term.
- The sitemap gives article dates as lastmod.
- Security headers are added: nosniff, SAMEORIGIN, Referrer-Policy, Permissions-Policy. X-Powered-By is removed.
- Images:
  - AVIF output turned on, and optimised images are cached for a week;
  - /shots is cached for a day.
- The decorative hero image loads at low priority.
- The Organization schema no longer sends an empty sameAs.
- Page language set to en-IN.

## Still to do (needs a decision or content)

1. **219 stock pages (/articles/*-order-blocks) are 89 to 93% identical.**
   - Add real per-stock data: current zones, retests held, daily range.
   - Otherwise, noindex all but about 30 to 50 of them.
   - Link them from sector hubs. They are currently 7 to 8 clicks deep.
2. **Thin guides.** "What is an order block" has 224 words.
   - Build 1,500 to 2,500 word pillar pages with real NSE chart examples.
3. **/blog and /articles overlap.** Merge them into one hub and 301-redirect the duplicates (for example, the two liquidity guides).
4. **Trust signals:**
   - a named founder or author with a bio;
   - an email on the site's own domain instead of Gmail;
   - a named grievance officer;
   - social profiles in .env (SOCIAL_*);
   - a 512x512 PNG logo.
5. **Share image.** Use a branded 1200x630 card under 300 KB. The current one is a 693 KB screenshot with a stale "market closed" label.
6. **Pricing schema.** Add Offer schema on /pricing, including the Pro + Telegram plan.
7. **Domain redirect.** Set http://orderblocks.in to redirect to www in a single hop. This is a Vercel domain setting.
8. **Off-site presence:**
   - YouTube explainers;
   - Reddit and TradingQnA;
   - Product Hunt and AlternativeTo;
   - submit the site to Bing Webmaster Tools and IndexNow.
9. **Content opportunities (ranked list in findings/content.md):**
   - NIFTY / BANKNIFTY order block pages;
   - an original "do order blocks work" data study;
   - a smart money concepts cluster (BOS, CHoCH, breaker block);
   - Hindi versions of the top guides.

## Competitors (full table in findings/competitors.md)

- **order-block.com** ("OrderBlock", Options Oracle, Gujarat) has almost the same product and site layout. It sells one plan at ₹7,999 for 6+6 months.
  - It has a named founder, 13+ named testimonials and a self-given 4.9★ (60) rating in its schema.
  - Its posts are 1.4k to 2.3k words, and it has an Instagram, YouTube and Telegram funnel.
  - It has no per-stock pages.
- **TradingView** holds most "order block indicator/scanner" results with free scripts. None of them ranks every F&O stock.
- **The other Indian scanners** are StockeZee (₹999/month, rich schema, YouTube), Tradomate (/screener/smc, Nifty 500) and MarketInOut (a bare "order block retest" results page that still ranks).
- **OneTradeJournal** competes on the journal and on long guides.
- **Openings:**
  - Chartink, Dhan and FYERS have no order-block scan.
  - No one has Hindi content.
  - A server-rendered "order block stocks today" list on /scanner would be unique.
  - A factual orderblocks.in vs order-block.com price comparison (₹499/month vs ₹7,999 up front).

## How to re-check

- **Scores:** run `/seo audit https://orderblocks.in` in Claude Code, then add a row to scores.csv.
- **Drift:** compare against the 2026-12-19 baselines for /, /pricing, /scanner and /blog/what-is-an-order-block with `/seo drift compare <url>`.
- **Search Console:** the service account autoapply-seo has Full access to sc-domain:orderblocks.in. Compare the next 90 days with the totals above.
- **Missing data sources:**
  - Real-user Core Web Vitals (CrUX) need "Chrome UX Report API" enabled in the key's Google Cloud project.
  - GA4 needs its property ID.
