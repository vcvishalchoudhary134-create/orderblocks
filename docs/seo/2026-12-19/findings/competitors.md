# Competitor Analysis: orderblocks.in (2026-12-19)

Method: render_page.py (raw mode) on 17 competitor and target URLs, plus curl for sitemaps and robots, plus 10 WebSearch queries. The search tool is not Google India, so rankings are directional.

## Headline findings
1. **order-block.com is a direct clone-level competitor that owns the brand demand.** It is "OrderBlock" by Options Oracle (Gujarat). It sells the same product: live order blocks and liquidity on F&O stocks, Bullish/Bearish boards ranked every minute, a market overview, a journal and videos. Its site structure is almost the same as orderblocks.in's (blog slugs such as what-is-an-order-block, /updates, /testimonials, /disclosures, /refund-policy). The ~4,000 navigational impressions in GSC ("order-block.com", "orderblock com") belong to this site. orderblocks.in cannot win those clicks and only picks up confused impressions.
2. **The non-brand SERP is dominated by TradingView script pages.** For "order block scanner/indicator", "smc india" and "supply demand zone scanner", in.tradingview.com script and idea pages hold most positions, often across several language subdomains. Below them are LuxAlgo library pages, education and glossary pages (Lemonn, OneTradeJournal, Sahi, equitiesindia) and a few niche Indian screeners (Tradomate, StockeZee, MarketInOut). No Indian SaaS clearly owns "order block scanner NSE". The query space is open, which is the main opportunity.
3. **Chartink, Dhan ScanX and FYERS have no native order-block scan.** A FYERS community thread asks for one. That gap supports positioning orderblocks.in as "the order block scanner Chartink doesn't have".
4. **orderblocks.in risk: 218 templated stock pages.** Pages under /articles/{symbol}-order-blocks are about 480 words each and about 89% identical to each other (difflib ratio: RELIANCE vs TCS 0.89, TCS vs HDFCBANK 0.88). That is scaled-content or doorway risk, and these pages outnumber the ~30 real articles by about 7 to 1.

## Competitor profiles

### 1. order-block.com (OrderBlock, by Options Oracle). Direct brand competitor
- Offer and price: one plan, "6 Months + 6 Free" at INR 7,999 (strike price INR 28,999), marketed as "INR 22/day". Checkout at /checkout?plan=yearly.
- Title: "OrderBlock: Live Order Blocks & Liquidity for F&O Stocks". Meta: "See live order blocks and liquidity on every Indian F&O stock..." H1: "See Actual Order Block & Liquidity". `lang="en-IN"`.
- Schema (homepage, one @graph): Organization (legalName, PostalAddress Gujarat IN, logo ImageObject, alternateName "Order Block"); WebSite (alternateName ["Order Block","order-block.com"], inLanguage en-IN); SoftwareApplication (FinanceApplication, AggregateRating 4.9/5 from 60 reviews, Offer INR 7,999); FAQPage (4 Q&As). Blog posts use BlogPosting + WebPage + BreadcrumbList with datePublished.
- Content: homepage ~1,016 words. 8 blog posts of 1,374-2,325 words (what-is-an-order-block 2,325; option-buying 1,722; for-indian-traders 1,374). /updates changelog (~1,085 words, versioned v2.7-v2.9). /testimonials (~2,271 words, named traders with cities). /about with "Our regulatory position".
- Trust: 13+ named testimonials with Indian cities and star ratings. Link to a Sensibull "verified P&L". Clear "not SEBI-registered, analytics only" disclaimer. Legal entity named.
- Off-site: Telegram t.me/shubhamtradingcoach (the founder's coaching brand, "Shubham"). /bio link-in-bio page ("4.8/5 rating", "My Daily Verified PnL", "My Telegram") points to Instagram/YouTube creator-led acquisition. 5 self-hosted demo videos plus Bunny CDN video.
- Stack: server-rendered HTML behind Caddy, strict CSP with nonces, no JS framework, fast. robots disallows /app, /api, /auth. Small sitemap (~20 URLs).
- Weaknesses: only ~8 articles, no per-stock pages, no glossary, one expensive annual plan, AggregateRating is self-asserted (first-party reviews; possible rich-result policy issue), Outlook support email.

### 2. TradingView (in.tradingview.com): SERP owner
- Offer: free charting plus community Pine scripts (e.g. "Options Order Block Engine by Market Chatters", "Institutional Early Entry OB Signals", "Smart Money Concepts SMC" pre-set for 9:15-15:30 IST, "Demand and Supply zone Screener" invite-only up to 40 symbols). Paid plans are separate (not verified here).
- Ranking page types: script pages and chart-idea pages, duplicated across country subdomains. These are indicator pages, not scanners. Each covers one symbol, or at most 5-40 tickers.
- Advantage: huge domain authority and UGC volume. Weakness: no ranked whole-F&O view, scripts are generic, and many are invite-only.

### 3. LuxAlgo (luxalgo.com/library). Global indicator vendor
- Offer: free library plus paid toolkits priced in USD (pricing not verified in this run). Order Blocks Screener (multi-ticker "Inside/Approaching" dashboard).
- Ranking page: /library/concept/bullish-bearish-order-block/. Title "Order Block: Definition & Indicators | LuxAlgo Library", ~928 words.
- Schema: very rich. DefinedTerm + DefinedTermSet, ItemList (12 implementations), FAQPage, Person, Brand, Organization, BreadcrumbList.
- Off-site: Discord, YouTube, X. Stack: Next.js on Vercel plus Ghost.
- Lesson: one concept hub page linking to many implementations, built with DefinedTerm/ItemList schema.

### 4. Tradomate (tradomate.one). Indian SMC screener
- Offer: SMC scanner for NSE/BSE (order blocks, FVG, BOS/CHoCH, liquidity sweeps; Nifty 500 universe, 1D default) plus AI backtesting. Pricing page is JS-heavy (only "Rs9..." fragments visible, so not verified).
- Ranking page: /screener/smc. Title "SMC Scanner - tradomate.one", H1 "SMC (Smart Money Concepts)", ~487 words with live tabular data.
- Schema: WebPage + BreadcrumbList on the tool page; Organization, SoftwareApplication, Offer and Audience on the homepage. Separate sitemaps for docs, blog, indices and directory.
- Off-site: YouTube @Tradomateone, Instagram, X, LinkedIn. Stack: Astro on Cloudflare.
- Lesson: the tool page itself is indexable and shows live, crawlable data rows.

### 5. StockeZee (stockezee.com). Free ICT/SMC screener
- Offer: "ICT & SMC Stock Screener (Free)" for FVG, MSS and liquidity sweeps on NSE F&O (5m/15m). Prime plans: INR 999/month, INR 5,999/year (homepage prices: 0 / 999 / 5,999 / 11,988).
- Title is keyword-dense: "ICT & SMC Stock Screener (Free): FVG, MSS & Liquidity Setups for Indian Stocks | StockeZee". `lang="en-IN"`.
- Schema: the richest among the Indian players. WebApplication, FinancialService, Offer, FAQPage, Organization with ContactPoint, WebSite SearchAction, BreadcrumbList.
- Trust: mentions SEBI-registered investment advisor context. Off-site: YouTube, Instagram, X, Facebook. Stack: Next.js on nginx.
- Lesson: puts "Free" in the title and serves a dedicated tool URL for each concept.

### 6. OneTradeJournal (onetradejournal.com). Journal and education content farm
- Offer: trading journal for Indian F&O traders with broker sync (Zerodha, Dhan, Upstox, Angel One). Free tier; paid INR 299 and INR 1,999.
- Ranks for "order block trading strategy Indian markets" with /strategies/order-block-trading (~2,316 words, worked INR examples, Article + FAQPage + BreadcrumbList, en-IN, dated 2026-12-08).
- Footprint: 621 URLs (174 tools, 114 learn, 87 glossary, 56 strategies, 49 indicators, 32 brokers, 14 compare). Homepage ~8,000 words. Named founder on X/LinkedIn.
- Competes directly with orderblocks.in's journal feature and its educational SMC queries. Stack: Next.js on Cloudflare.

### 7. MarketInOut (marketinout.com). Legacy screener
- Page /stock-screener/order-block-retest/india. Title "Bullish Order Block Retest Stocks on the BSE", H1 "Order Block", ~534 words of daily-updated tabular results. No meta description and no schema. IIS server.
- Ranks on exact-match URL and freshness alone. That shows a crawlable, daily-updated results list can rank with almost no other SEO.

### 8. Broker and education glossaries (Lemonn, Sahi, equitiesindia, Dhan)
- Lemonn /blog/glossary/order-block/: ~672 words, BreadcrumbList only, notes SEBI RA. Sahi (SEBI-registered broker) now returns 410 on its OBD indicator guide, so it is losing that slot. Dhan ScanX support pages rank for "scanner" queries but show no OB filter.
- Chartink (homepage is a JS-rendered SPA, no H1, no schema) has no order-block scan; its site search only returns trade/order-book data articles.

### Not verified in this run
StockEdge, Trendlyne, Definedge, Streak and Tradingfinder did not appear in the SERPs sampled. Tradingfinder appears only as TradingView script authors. YouTube results were not returned by the search tool. Check them in Google India with an incognito session or a SERP API.

## Comparison table

| | orderblocks.in | order-block.com | TradingView | LuxAlgo | Tradomate | StockeZee | OneTradeJournal | MarketInOut |
|---|---|---|---|---|---|---|---|---|
| Product | OB scanner + charts + strength board + journal | Same (clone-level) | Charts + Pine scripts | Indicators | SMC screener + backtest | ICT/SMC screener | Journal + education | Generic screener |
| Price | INR 99 (7d) / 499/mo / 6,999/yr, up to 999 | INR 7,999 per 12 mo | Free + paid | USD paid | Unclear | Free + 999/mo, 5,999/yr | Free + 299 / 1,999 | Free + paid |
| Ranking page type | Homepage, tool pages, blog | Homepage (brand) | Script and idea pages | Concept library | Tool page | Tool page | Long guide | Results list |
| lang | en | en-IN | multi | en | en | en-IN | en-IN | en |
| Schema | Org (sameAs empty), WebSite, SoftwareApplication + Offer, FAQPage, BlogPosting | + AggregateRating, legalName, address, alternateName | n/a | DefinedTerm, ItemList, FAQ, Person | WebPage, Breadcrumb, SoftwareApp | WebApplication, FinancialService, SearchAction, FAQ | Article, FAQ, SoftwareApp, SearchAction | None |
| Content depth | ~30 articles (450-800 w) + 218 templated stock pages (~480 w, 89% similar) | 8 posts (1.4-2.3k w) | Huge UGC | ~900 w hubs | ~490 w + live data | ~420 w | 621 URLs, 2.3k-w guides | ~530 w data |
| Hindi | No | No | Partial (UI) | No | No | No | No | No |
| Named founder | No (About ~164 words) | Yes ("Shubham", Telegram) | n/a | Team | No | No | Yes | No |
| Reviews / ratings | Testimonials page, no rating schema | 4.9/60 schema + 13 named reviews + verified P&L | Script likes | Trustpilot (not verified) | No | No | No | No |
| Off-site | None linked (sameAs []) | Telegram, Instagram bio, video | Massive | Discord, YouTube, X | YouTube, Instagram, X, LinkedIn | YouTube, Instagram, X, Facebook | X, LinkedIn | None |
| Stack | Next.js on Vercel (bom1) | Server HTML, Caddy | n/a | Next.js, Vercel | Astro, Cloudflare | Next.js, nginx | Next.js, Cloudflare | IIS |

## Gaps where orderblocks.in can win
1. **"Order block scanner NSE" has no strong Indian owner.** The results are TradingView scripts limited to 5-40 tickers. orderblocks.in can show all 218 F&O stocks live, which no ranking competitor does.
2. **Live crawlable data.** MarketInOut and Tradomate rank on crawlable result tables. Rendering today's top order-block stocks server-side on /scanner (with a date stamp) adds freshness and uniqueness.
3. **Broker-gap positioning.** Chartink, Dhan and FYERS lack OB scans. Pages like "/articles/orderblocks-vs-chartink" already exist and can be strengthened with "Chartink order block scan alternative" angles.
4. **Hindi.** No competitor has Hindi content, and Indian F&O retail is heavily Hindi-first on YouTube.
5. **Trust gap vs order-block.com.** The competitor has named reviews, ratings, a verified P&L, a legal entity and an address. orderblocks.in has `sameAs: []`, a ~164-word About page and no named people.
6. **Brand differentiation.** The competitor's queries ("order-block.com website review") can be partly served with an honest comparison page. Lasting value comes from building a distinct "OrderBlocks.in" brand, not from targeting their name.

## 10 actions ranked by impact
1. **Fix the 218 templated stock pages (high risk, high impact).** Give each page unique, data-driven content: last 20 sessions of detected zones with dates, hit/miss stats, sector peers, current zone levels, and an updated date. Otherwise noindex all but the top ~50 most-searched symbols. At 89% similarity, they invite a scaled-content demotion that can drag down the whole domain.
2. **Make /scanner a live, crawlable tool page.** Server-render today's top 10-20 bullish/bearish order-block stocks with zone levels and a timestamp, refreshed via ISR. Target "order block scanner", "order block screener NSE" and "order block stocks today". Add a SoftwareApplication/WebApplication entity, mirroring StockeZee's pattern.
3. **Build E-E-A-T and brand entity.** Expand /about to 600+ words with a named founder, photo, trading background, legal entity and city. Fill Organization `sameAs` (YouTube, X, Telegram, Instagram, LinkedIn). Add Person schema on articles. Set `lang="en-IN"`.
4. **Launch a YouTube channel plus Telegram.** Post daily 60-90 second "today's order block stocks" Shorts that link back. Every serious competitor (order-block.com, Tradomate, StockeZee, LuxAlgo) runs a video and social funnel. It is also the only way to rank for video-heavy SERPs.
5. **Disambiguate from order-block.com.** Use a distinct visual brand and wordmark ("OrderBlocks.in"). Add WebSite `alternateName` values like "OrderBlocks India" (never the competitor's name). Publish one factual "orderblocks.in vs order-block.com" comparison (pricing: INR 499/month vs a INR 7,999 annual commitment) to catch "order-block.com review" impressions. Keep it honest to avoid legal risk.
6. **Create a smart-money-concepts hub on the LuxAlgo model.** Make a /learn/smart-money-concepts pillar (2,000+ words, India examples) linking existing articles on FVG, BOS, liquidity sweeps, OB vs supply/demand and mistakes. Use DefinedTerm/DefinedTermSet + ItemList + FAQPage schema.
7. **Deepen the core articles.** Current pages are 450-800 words, while ranking competitors run 1,400-2,300 words (order-block.com, OneTradeJournal). Expand "what is an order block", "order blocks for option buyers" and "best order block scanners for NSE" to 1,500+ words with real NSE chart screenshots, worked INR examples and dated updates.
8. **Add first-party trust signals.** Collect named testimonials with city and trading style. Add an optional verified P&L or a "sample day" case study and a public changelog cadence. Add AggregateRating only if reviews are collected and shown on the page per Google policy (order-block.com's self-serving rating is a risk, not a model to copy blindly).
9. **Publish a Hindi version of the top pages.** Cover the homepage, /scanner, "order block kya hai" and "smart money concept hindi" with hreflang en-IN/hi-IN. No competitor covers Hindi.
10. **Run a "Chartink / TradingView alternative" plus broker-integration content cluster.** Cover "chartink order block scan", "tradingview order block indicator for nifty vs scanner", "order block on Zerodha Kite/Dhan" and "nifty / banknifty order blocks today" (a daily-updated index page). These are intents the TradingView results only partly satisfy.

## Limitations
- The WebSearch tool is not Google.co.in, so exact rank positions, AI Overview, PAA and YouTube carousels were not observed. Verify with GSC query data or a SERP API.
- No backlink data (Ahrefs/Semrush/Moz were not used). Authority comparisons are qualitative.
- Paid pricing for TradingView, LuxAlgo and Tradomate was not verified (the Tradomate pricing page is JS-rendered).
- StockEdge, Trendlyne, Definedge, Streak and YouTube creators were not surfaced by the sampled queries and were not analysed.
