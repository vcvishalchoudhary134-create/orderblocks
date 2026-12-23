# GEO / AI Search Readiness - https://www.orderblocks.in
Audit date: 2026-12-19 | Category: AI Search Readiness

## Score: 56 / 100

| Dimension | Weight | Score | Weighted |
|---|---|---|---|
| Citability | 25% | 55 | 13.8 |
| Structural readability | 20% | 75 | 15.0 |
| Multi-modal content | 15% | 35 | 5.3 |
| Authority and brand signals | 20% | 20 | 4.0 |
| Technical accessibility | 20% | 88 | 17.6 |
| **Total** | | | **~56** |

The technical setup is strong: server-rendered pages, all AI crawlers allowed, a good llms.txt, an RSS feed and FAQ schema. The score is held back by the entity and authority side: no named person behind the site, an empty sameAs list, no off-site mentions found, and no sources cited. Core passages are also thin, and 219 templated stock pages carry scaled-content risk.

## AI crawler access (robots.txt plus live user-agent test)
robots.txt has a single `User-agent: *` group (Allow /; Disallow /app /admin /api /checkout) and a Sitemap line. Every homepage request below returned HTTP 200 with the same 212,598 bytes, so no WAF or CDN (Vercel) blocks any user agent.

| Bot | Governs | robots.txt | Live fetch |
|---|---|---|---|
| OAI-SearchBot | ChatGPT Search citations | Allowed | 200 |
| GPTBot | OpenAI training only | Allowed | 200 |
| Claude-SearchBot | Claude search citations | Allowed | 200 |
| ClaudeBot | Anthropic training only | Allowed | 200 |
| PerplexityBot | Perplexity search | Allowed | 200 |
| Google-Extended | Gemini/Vertex training and grounding (not AI Overviews; those follow Googlebot) | Allowed | 200 |
| Applebot-Extended | Apple Intelligence training only | Allowed | 200 |
| CCBot | Common Crawl (training corpora) | Allowed | 200 |

Note: the test spoofed user-agent strings only. A WAF that checks bot IP ranges could still behave differently, but on Vercel with no bot rules that is unlikely.

## llms.txt: present and well formed (minor bloat)
- 200, text/plain, 26.6 KB. Correct structure: H1, blockquote summary, then H2 sections Features / Guides / Blog / Stock pages / Company, with descriptive link notes on Features and Blog.
- The summary is excellent and citable ("scans 218 NSE F&O stocks ... analysis only: no buy or sell calls").
- Issue: 219 per-stock links (about 80% of the file) bury the important pages. Guides links have no descriptions.
- Missing: /llms-full.txt (404). Markdown twins (`/index.md`, `/how-it-works.md`, `/blog/what-is-an-order-block.md`) all 404.
- RSS: /feed.xml returns 200 with 28 items and is linked from `<head>`. Sitemap: 200.

## Findings

### F1. No named person or verifiable entity behind the brand (HIGH)
Evidence: the Organization JSON-LD has `"sameAs": []`. Article and BlogPosting `author` is the Organization, never a Person. The /about page and its FAQ ("Who runs OrderBlocks?") answer only "Order Blocks, based in Mohali" plus a personal gmail address. No founder name, company registration, LinkedIn, X, YouTube or Telegram profile links. No Wikipedia or Wikidata entity (0 hits on both APIs). For a finance tool (a YMYL topic), AI engines discount unattributed sources.
Fix: add a founder or author Person (name, role, short trading or engineering background, photo, LinkedIn) on /about and as `author` in Article schema. Fill `sameAs` with every real profile (LinkedIn company page, X, YouTube, Telegram channel, Product Hunt). Use a domain email (for example support@orderblocks.in). Add the legal entity name and address to Organization (`legalName`, `address`, `founder`, `foundingDate`, `contactPoint`).

### F2. No off-site brand mentions found (HIGH)
Evidence: Wikipedia and Wikidata return 0 results for "OrderBlocks" / "orderblocks.in". Reddit's unauthenticated API returned 403, so Reddit is unverified. Scripted search-engine checks were bot-degraded (Bing returned unrelated food and dictionary results) or blocked, so SERP presence could not be measured reliably. No outbound sameAs profiles exist to anchor the entity.
Fix: YouTube is the strongest correlate (~0.74) of AI citation. Publish short screen recordings ("Nifty F&O order blocks today", "how a zone is drawn") that link to the site. Take part as yourself in r/IndianStreetBets, r/IndiaInvestments and r/Daytrading, where self-promotion is allowed. List the site on Product Hunt, IndieHackers, AlternativeTo (as an alternative to Chartink and TradingView) and Indian trading forums (TradingQnA by Zerodha, Traderji).

### F3. The flagship definition page is thin (HIGH)
Evidence: /blog/what-is-an-order-block has about 224 words of body text. The "short answer" block (about 60 words) is a clean, extractable definition, which is good. But the sections "Why traders watch it", "When it counts" and "When it is finished" are each 1-3 sentences. There are no examples, no worked chart, no history of the term (ICT / smart-money origin) and no comparison table. Competing pages for "what is an order block" (Investopedia-style explainers, broker blogs, TradingView ideas) run 1,500+ words.
Fix: expand to about 1,200-1,500 words. Add a worked NSE example with real candles (date, stock, OHLC values), a bullish and bearish SVG with alt text, an "Order block vs support/resistance vs FVG" table, and question-style H2s ("How do you identify an order block?", "Do order blocks work in Indian markets?"). Keep the first 40-60 words of each section as a direct answer. Add a named author and datePublished (only dateModified is present now).

### F4. 219 templated stock pages carry scaled-content risk (HIGH)
Evidence: /articles/adanient-order-blocks has about 447 words, but they are a template. Only the symbol, company name and sector change ("checked about every 2 minutes with the same rules as the other 217 F&O stocks"). The page has no live or historical stock-specific data. There are 219 of these in the sitemap and llms.txt.
Fix: either add unique data to each page (recent zones, current price versus nearest zone, ATR, sector rank, last 5 sweeps, a server-rendered snapshot updated daily) or noindex them and remove them from llms.txt. Unique data per stock would make these the best-citable pages for "<SYMBOL> order blocks" queries.

### F5. No sources cited, no statistics (MEDIUM)
Evidence: the only outbound link on any audited page is wa.me. "Best order block scanners for NSE (2026)" and the vs-TradingView and vs-Chartink pages compare competitors without linking to them. There are no NSE, SEBI or source links, even for claims like the 218 F&O stocks.
Fix: link the NSE F&O list, the SEBI rules on research analysts, and each competitor's product page. Add a backtest or statistics page (for example "% of fresh demand zones on NSE F&O that held on first return, Jan-Nov 2026, n=X"). Original data is the most-cited asset type in AI answers.

### F6. Headings are mostly not question-based (MEDIUM)
Evidence: homepage H2s are product labels ("Strength board", "Simple pricing", "Plans"). /how-it-works uses "The rules" and "Words used on the charts". Question phrasing appears only in the FAQ blocks, which are short (often 1-2 sentences).
Fix: where natural, rephrase as queries ("How does OrderBlocks find a demand zone?", "What is a liquidity sweep?"). Give each FAQ answer 40-80 words with one specific fact.

### F7. No Markdown or llms-full.txt (LOW-MEDIUM)
Evidence: all `.md` URLs and /llms-full.txt return 404.
Fix: generate /llms-full.txt (full text of guides, how-it-works, the disclosures rules and pricing) at build time. Optionally serve `.md` routes for the guides. Trim the 219 stock links into a single "Stock pages" index link.

### F8. Multi-modal is limited (MEDIUM)
Evidence: no `<img>` content images, video or tables on the audited content pages. Diagrams are inline SVG; the how-it-works SVG does have `role="img"` and a good aria-label, which is good. The og:image is present.
Fix: add an annotated chart screenshot per guide (real `<img>` with descriptive alt so image search and multimodal LLMs can use it), embed one YouTube explainer per guide, and add comparison tables (HTML `<table>`) on the vs-pages.

### F9. Accessibility tree for agents: good (INFO)
Evidence: html lang="en", one `<main>`, header and footer, 7-8 `<nav>` with about 25 aria-labels, `<article>` on content pages, no images missing alt (1 decorative empty alt). Definitions use list or dl patterns that extract cleanly.
Minor: 7-8 nav landmarks per page is noisy. Make sure each has a distinct aria-label, and consider fewer.

### F10. Schema gaps (MEDIUM)
Evidence: the Organization logo is SVG (Google prefers raster, at least 112px). Article has no datePublished or image. The /how-it-works page could carry HowTo or DefinedTermSet. SoftwareApplication has no `aggregateRating` or `featureList` (only add a rating if reviews are real and on-page).
Fix: use a PNG logo. Add `datePublished`, `image`, and a Person `author`. Add a DefinedTermSet for the chart glossary. Add `featureList` to SoftwareApplication.

## Search-experience check (order block scanner / order block indicator india / nifty order blocks)
Not reliably measurable from this environment. Bing returned bot-degraded results (food delivery and dictionary pages), DuckDuckGo served a CAPTCHA, and the scripted query was blocked, so no ranking evidence is claimed.
Expected landscape for these queries (based on typical SERPs, not verified here): TradingView indicator/script pages ("Order Blocks" by LuxAlgo and others) and TradingView ideas; YouTube tutorials (Hindi and English SMC/ICT creators); Chartink screener pages; broker and education blogs (Zerodha Varsity-style, StockGro, Angel One, Groww). The site is new (content dated December 2026) with no off-site mentions, so it very likely does not rank or get cited for these terms yet.
Recommendation: verify in Google Search Console and Bing Webmaster Tools (Bing feeds ChatGPT Search and Copilot) and submit the sitemap to both. Track these 3 queries plus "best order block scanner india" and "orderblocks" brand queries manually in ChatGPT, Perplexity and Gemini.

## Platform readiness (estimates)
| Platform | Score | Why |
|---|---|---|
| Google AI Overviews | 40 | Crawlable and well structured, but a new domain with low E-E-A-T for a YMYL finance topic and thin definitional content |
| ChatGPT Search | 35 | OAI-SearchBot is allowed; depends on the Bing index (unverified); no Reddit or YouTube footprint |
| Perplexity | 45 | Allowed; favours crisp definitions and llms.txt-friendly sites, but needs off-site corroboration |
| Bing Copilot | 35 | Bing indexing unverified; submit to Bing Webmaster Tools and IndexNow |

## Top 5 highest-impact changes
1. Build the entity: named founder or author Person, filled sameAs, domain email, legal entity on /about (effort: about 2-3 hours).
2. Start an off-site footprint: a YouTube channel with 5 short NSE order-block explainers, plus Reddit and TradingQnA participation, Product Hunt and AlternativeTo listings (effort: ongoing, about 1 day to start).
3. Expand /blog/what-is-an-order-block and the 7 other guides to 1,000-1,500 words with worked NSE examples, tables, question H2s, and cited sources (effort: about 1-2 days).
4. Fix the 219 stock pages: add unique per-stock data (zones, nearest-zone distance, sector rank, daily snapshot) or noindex them (effort: 1-2 days dev).
5. Publish an original-data page (zone hold-rate statistics across F&O stocks) plus llms-full.txt, and submit to Bing Webmaster Tools and IndexNow (effort: about 1 day).

## Structured findings (for audit-data.json, AI Search Readiness)
```json
{"category":"AI Search Readiness","score":56,"findings":[
{"id":"geo-entity","severity":"high","title":"No named person/entity; Organization sameAs empty","evidence":"Organization JSON-LD sameAs: []; author=Organization; About FAQ names only 'Order Blocks, based in Mohali' + gmail","fix":"Add founder Person, sameAs profiles, domain email, legalName/address"},
{"id":"geo-offsite","severity":"high","title":"No off-site brand mentions found","evidence":"Wikipedia/Wikidata 0 hits; Reddit unverified (403); SERP checks blocked","fix":"YouTube explainers, Reddit/TradingQnA, Product Hunt/AlternativeTo"},
{"id":"geo-thin-definition","severity":"high","title":"Flagship 'What is an order block' ~224 words","evidence":"extracted body ~224 words, sections 1-3 sentences","fix":"Expand to 1,200-1,500 words with examples, table, question H2s"},
{"id":"geo-scaled-stock-pages","severity":"high","title":"219 templated stock pages","evidence":"/articles/adanient-order-blocks: only symbol/name/sector vary","fix":"Add unique per-stock data or noindex"},
{"id":"geo-no-citations","severity":"medium","title":"No outbound sources or statistics","evidence":"Only outbound link is wa.me on all audited pages","fix":"Cite NSE/SEBI/competitors; publish original zone statistics"},
{"id":"geo-headings","severity":"medium","title":"Few question-based headings","evidence":"H2s like 'The rules', 'Plans'","fix":"Rephrase to query-style headings; 40-80 word FAQ answers"},
{"id":"geo-schema","severity":"medium","title":"Schema gaps","evidence":"SVG logo, no datePublished/image on Article, no Person author","fix":"PNG logo, datePublished, Person author, DefinedTermSet"},
{"id":"geo-multimodal","severity":"medium","title":"No images/video/tables on content pages","evidence":"0 content <img>, 0 video, 0 table","fix":"Annotated chart screenshots, YouTube embeds, comparison tables"},
{"id":"geo-markdown","severity":"low","title":"No llms-full.txt or .md routes; llms.txt bloated","evidence":"404s; 219 of ~260 llms.txt links are stock pages","fix":"Generate llms-full.txt; collapse stock links"},
{"id":"geo-crawlers","severity":"pass","title":"All AI crawlers allowed, no WAF blocking, SSR","evidence":"All 8 UAs 200 identical bytes; is_spa false","fix":"None"},
{"id":"geo-llmstxt","severity":"pass","title":"llms.txt present and well formed","evidence":"200 text/plain 26.6KB, H1+summary+H2 sections","fix":"Minor trimming"}]}
```
