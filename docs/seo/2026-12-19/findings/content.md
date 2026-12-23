# Content Quality / E-E-A-T: orderblocks.in

Audited 2026-12-19. 30 pages fetched with render_page.py (`--mode never`; all were SSR, not SPA). Scores use `extracted_text` (main content only).
Sitemap: 280 URLs = 22 core/legal + 8 /blog guides + 20 editorial /articles + **219 templated per-stock /articles/*-order-blocks pages** + 11 /articles/page/N pagination URLs. No `<lastmod>` on any URL.

## Scores

| Metric | Score |
|---|---|
| **Content Quality (overall)** | **42 / 100** |
| E-E-A-T composite | 40 / 100 |
| - Experience (20%) | 30 |
| - Expertise (25%) | 45 |
| - Authoritativeness (25%) | 20 |
| - Trustworthiness (30%) | 60 |
| AI citation readiness | 65 / 100 |
| Readability | 90 / 100 (Flesch 74-90, avg sentence 10-15 words) |
| Templated metadata (metadata_template.py, 27 pairs) | site_risk **low**, templated_ratio 0.0, shared_cta_phrases none |

(Weights are this skill's internal model, not Google's.)

## Word counts (main content)

| Page | Words | Floor | Status |
|---|---|---|---|
| / (home) | 831 | 500 | OK |
| /scanner | 769 | 800 | Borderline |
| /order-block-charts | 710 | 800 | Under |
| /strength-board | 663 | 800 | Under |
| /market-map | 622 | 800 | Under |
| /trading-journal | 614 | 800 | Under |
| /how-it-works | 589 | 800 | Under |
| /about | 164 | n/a | Thin for YMYL |
| /testimonials | 185 | n/a | No reviews at all |
| /updates | 240 | n/a | OK for changelog |
| /blog/* (8 guides) | 154-224 | 1,500 | **Severely thin** |
| /articles editorial (sampled 7) | 219-532 | 1,500 | **Thin** |
| /articles/{stock}-order-blocks (219) | ~455-460 | 300-500 | Templated, 89% identical |

## Findings

### C1. CRITICAL: 219 templated stock pages (scaled-content pattern)
Evidence: /articles/reliance-order-blocks vs /articles/axisbank-order-blocks have a word-level similarity ratio of **0.892**. The only variables are ticker, company name, sector, a one-line sector blurb and the peer list. Every page has the same takeaways, the same "How {X}'s zones are drawn", the same routine and the same disclaimer. All 219 have datePublished = dateModified = 2026-12-10, the same day as the rest of the editorial corpus. They make up 78% of the sitemap. The pages say themselves that they hold no stock-specific analysis ("Live zones and rankings are inside the app"). Generated from `d:\Vishal\OrderBlock\src\content\stock-articles.ts`.
Risk: this matches Google's scaled content abuse policy (March 2024), and helpfulness signals now sit inside core ranking, so it can pull down the whole site.
Fix (choose one):
1. Best: add per-stock data that a template cannot fake. Use historical/lagged stats from the scanner: number of zones formed in the last 90 days, % of first retests that held, median distance to zone, normal daily range, lot size, sector correlation, and a dated example chart of a past zone (at least 3 months old, see C9). Target 600+ unique words or data points per page.
2. Otherwise: `noindex` all but the ~30-50 highest-demand tickers (NIFTY heavyweights, bank stocks), and fold the rest into ~15 sector hub pages ("Bank stocks order blocks", "IT stocks order blocks").
3. Move them out of /articles to /stocks/{symbol} so they don't flood the editorial blog listing (11 pagination pages are mostly stock pages).

### C2. CRITICAL: Editorial content is thin across the board
Evidence: the 8 /blog guides have 154-224 words each. "What is an order block?", the site's core head-term page, is 224 words. SMC explainer: 219 words. FVG vs OB: 250. Liquidity sweep: 333. Common mistakes: 333. Best scanners for NSE: 532. The /articles hub describes them as "In-depth articles" and /updates as "longer articles". Every article shows "2 min read". There are no real NSE chart examples, dates, tickers or outcomes; diagrams are SVG schematics only.
Fix: turn the core topics into 1,500-2,500-word pillars with annotated real charts (ticker, date, timeframe), step-by-step rules, edge cases, a worked trade with the invalidation level, and a FAQ. Start with "What is an order block" and "Smart money concepts".

### C3. HIGH: /blog and /articles overlap and cannibalise each other
Evidence: /articles is titled "Blog: Order Blocks, Liquidity and NSE Stocks" with H1 "The OrderBlocks blog". /blog has H1 "Guides" and title "Order Block Guides". So two hubs both call themselves the blog. Confirmed near-duplicate: /blog/what-liquidity-means (172 words) vs /articles/liquidity-sweep-explained (333 words). They share the same thesis, the same "stops below lows / breakout entries" explanation and the same "wait for the candle close" takeaway. Likely further pairs, by title and scope (verify): /blog/position-size-and-journal and /articles/what-to-track-in-a-trading-journal; /blog/a-daily-routine and /articles/first-hour-of-trading-nse; /blog/read-the-market-first and /articles/market-breadth-for-intraday-traders; /blog/what-is-an-order-block and /articles/common-order-block-mistakes plus /articles/order-block-vs-supply-and-demand-zone.
Fix: use a single /learn (or /blog) hub. Merge each duplicate pair into the stronger URL with a 301 redirect. Keep product how-tos ("How to read an OrderBlocks chart") as /help or docs.

### C4. HIGH: No human authorship (YMYL)
Evidence: every Article/BlogPosting has `author: {"@type":"Organization","name":"OrderBlocks"}` (`src/app/(site)/articles/[slug]/page.tsx:37`, `src/app/(site)/blog/[slug]/page.tsx:40`). Bylines read "OrderBlocks guides" / "OrderBlocks blog". The About page names no founder and gives no trading or market background.
Fix: add a named author (Person) with an /authors/{name} page: years trading NSE F&O, any NISM certifications, LinkedIn/X `sameAs`. Add a visible byline and a "Reviewed by" line on finance articles. If a SEBI-registered RA or a NISM-certified person reviews the content, say so.

### C5. HIGH: About page too thin for a paid YMYL product
Evidence: 164 words of main content. No founder, no team, no company or legal entity name, no address, no founding story beyond one paragraph, no methodology credentials.
Fix: 600+ words covering who builds it and their trading background, why, the legal entity (proprietorship/LLP/Pvt Ltd name, GSTIN if registered), city address, data sources, and links to the rules on /how-it-works and /disclosures. Add the `Organization` schema with `founder`, `address` and `sameAs`.

### C6. HIGH: Trust gaps on Contact and Disclosures
Evidence: support email is a personal Gmail (vdvishalwebdev@gmail.com). The grievance officer is listed as "Private, Order Blocks, Mohali", with no person named. /disclosures states "Prices currently come from an unofficial public source and can be delayed". The site takes payments via Razorpay.
Fix: use a domain email (support@orderblocks.in) and name the grievance officer (IT Rules 2021 / Consumer Protection (E-Commerce) Rules expect a name). Get a licensed or authorised data feed (broker API or an NSE-licensed vendor) and update the disclosure. "Unofficial source" undermines trust in a paid data product and may be a licensing problem.

### C7. MEDIUM: Testimonials page has no testimonials
Evidence: /testimonials has 185 words, all of them policy ("How reviews work"), and zero reviews. The meta description says "What paying users say about OrderBlocks". /disclosures says "We choose which ones to publish", while /testimonials says "No edits, no cherry-picked quotes". These are close but worded inconsistently.
Fix: `noindex` the page until it has at least 5 real reviews, or remove it from the sitemap. Align the wording. Don't add Review/AggregateRating schema for first-party reviews of your own product.

### C8. MEDIUM: Bulk publication dates, no freshness signals
Evidence: all sampled articles and stock pages show published/modified 2026-12-10. Legal pages show 2026-12-03. The sitemap has no `<lastmod>`. The site is about two weeks old.
Fix: emit real `lastModified` in `src/app/sitemap.ts`. Stagger new content. Update dateModified only on real edits. The "(2026)" in the comparison title is fine, but revisit it each year.

### C9. MEDIUM: Possible SEBI compliance exposure from content plus the paid alerts (needs legal review, not legal advice)
Evidence: SEBI non-registration is disclosed clearly on every page (good). However, the Pro + Telegram plan sells "Live alert when a top stock reaches its zone" for named stocks, and the stock pages discuss named securities. SEBI's 2024-25 rules on unregistered entities and finfluencers restrict unregistered persons from giving recommendations or using live or recent (under 3 months) price data in educational content.
Fix: get a securities lawyer to check that the paid live alerts and per-stock content fall within the permitted "tool/analytics" scope. In editorial content, use chart examples that are at least 3 months old.

### C10. MEDIUM: Feature pages under the 800-word floor and the core blog titles lack keywords
Evidence: /how-it-works 589, /trading-journal 614, /market-map 622, /strength-board 663, /order-block-charts 710. Blog titles are short and generic: "A simple daily routine | OrderBlocks" (36 chars), "Position size and the journal" (43), "The first return to a zone" (40). Their meta descriptions are 53-82 chars and are taglines, not summaries.
Fix: put the query into titles, e.g. "Intraday Trading Routine for NSE F&O: Pre-Open to Close". Write 140-155 character descriptions. Add worked examples and comparison tables to the feature pages.

### C11. LOW: /disclaimer metadata
Evidence: /disclaimer has no canonical tag and inherits the homepage meta description ("Order block stocks for NSE F&O, updated through the day... Try it for 7 days.").
Fix: give it its own description and a self-canonical. Check the other legal pages for the same issue.

### C12. LOW: FAQPage schema on every page
Evidence: FAQPage JSON-LD sits on ~every page, including /about, /contact and /updates. FAQ rich results have been limited to authoritative government and health sites since Aug 2023, so this earns no SERP feature. It is harmless and mildly useful for AI parsing.
Fix: no action needed. Keep the FAQs that answer real queries and drop the boilerplate ones.

### C13. LOW: Brand name in meta descriptions
metadata_template.py flagged `brand_suffix_in_description` (low) on /about and the stock pages. The tool reports no templated metadata and no shared CTA. Site risk: low.

## Strengths (keep)
- Readability is excellent: Flesch 74-90, plain language, takeaways first.
- The rules are published and testable on /how-it-works and /disclosures, a real expertise and trust signal.
- The regulatory position is transparent: "not registered with SEBI", no tips, and the SEBI Jan 2023 study is cited correctly (9/10 F&O traders lose).
- The comparison article discloses its bias ("We make OrderBlocks, so read this with that in mind"), names competitor strengths and is dated.
- AI readiness is good: llms.txt, feed.xml, Key takeaways blocks, a "The short answer" definition paragraph, and an article written for AI agents.

## AI citation readiness: 65/100
Positives: self-contained definitional sentences ("An order block is the last candle against the trend before price moves away strongly"), takeaways lists, consistent numeric facts (218 stocks, ~2 min, 5/15 min), llms.txt.
Gaps: there is no original data worth citing (no statistics, studies or tables), the author is not a person, and the passages are too short to win on comparative or "how" queries. The duplicate URLs split citation signals.
Fix: publish one original data study (C-opportunity #2) and add HTML comparison tables (OB vs FVG vs S/D zone; scanner vs TradingView vs Chartink).

## Ranked content opportunities

| # | Topic | Target query (India intent) | Page type |
|---|---|---|---|
| 1 | Definitive order block guide with real NSE chart examples (merge /blog/what-is-an-order-block + mistakes + OB vs S/D) | "order block", "what is order block in trading", "order block trading strategy" | 2,500-word pillar |
| 2 | Original study: how often do first retests of order blocks hold on NSE F&O (5m vs 15m, by sector) | "do order blocks work", "order block success rate" | Data study / linkable asset |
| 3 | NIFTY / BANKNIFTY / FINNIFTY order block pages (indices, plus how to read index zones on expiry) | "nifty order blocks", "bank nifty order block", "nifty supply and demand zones" | Index landing pages (lagged examples) |
| 4 | Order block indicator for TradingView: what the popular scripts do and how they differ, plus a free OrderBlocks Pine script or companion | "order block indicator", "order block indicator tradingview", "best order block indicator" | Resource / tool page |
| 5 | Smart money concepts complete guide (expand the 219-word SMC page) plus a cluster: BOS, CHoCH, mitigation block, breaker block, inducement, premium/discount | "smart money concepts", "smc trading", "choch vs bos", "breaker block" | Pillar + 6 cluster articles |
| 6 | Hindi editions of the top 3 pillars | "order block kya hai", "smart money concept hindi" | hi-IN pages with hreflang |
| 7 | Chartink alternative: why OB scans can't be written in Chartink, with the closest approximation scan | "order block scanner chartink", "chartink order block scan" | Comparison / how-to |
| 8 | Order block scanner for NSE: richer /scanner landing with a demo, sample (delayed) output and a methodology table | "order block scanner", "order block scanner nse", "smc scanner india" | Product landing (expand to 1,200+ words) |
| 9 | Sector hub pages replacing thin stock pages | "bank stocks order blocks", "it stocks supply demand zones" | Programmatic hubs with unique data |
| 10 | Order blocks for option buyers on expiry day (expand the 170-word guide) | "order block option buying", "bank nifty expiry strategy order block" | Long-form guide |
| 11 | Free F&O P&L / brokerage + STT calculator linked to the journal | "f&o brokerage calculator", "intraday p&l calculator", "trading journal excel india" | Free tool page |
| 12 | Best timeframe for order blocks (5m vs 15m vs 1h), expanding the existing article | "best timeframe for order blocks intraday" | Guide |
| 13 | Order block vs support and resistance | "order block vs support resistance" | Comparison article |
| 14 | Liquidity sweep / liquidity grab (merge both liquidity URLs) | "liquidity sweep", "liquidity grab in trading" | Consolidated guide |
