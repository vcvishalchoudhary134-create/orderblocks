import Link from "next/link";
import { PageEnd } from "@/components/PageParts";
import { allArticles, longDate, pageCount, PER_PAGE, readMins } from "@/content/articles";

const FAQ = [
  ["How is the blog different from the guides?", "Guides are short and teach one idea each. Blog articles go deeper, compare tools and walk through a full process."],
  ["Is there a page for every stock?", "Yes. Every stock OrderBlocks scans has its own page explaining how its zones are drawn and how to read it with its sector."],
  ["Do the articles give trade ideas?", "No. They explain concepts and process. They never say what to buy or sell."],
  ["Are the articles free?", "Yes. Everything on the blog is free to read."],
] as const;

const href = (n: number) => (n === 1 ? "/articles" : `/articles/page/${n}`);

// Page numbers with gaps: 1 … 4 5 6 … 12
function numbers(current: number, last: number) {
  const keep = new Set([1, last, current - 1, current, current + 1].filter((n) => n >= 1 && n <= last));
  const out: (number | "gap")[] = [];
  [...keep].sort((a, b) => a - b).forEach((n, i, all) => {
    if (i && n - all[i - 1] > 1) out.push("gap");
    out.push(n);
  });
  return out;
}

function Pagination({ page, last }: { page: number; last: number }) {
  const btn = "inline-flex min-w-10 items-center justify-center rounded-full border border-line px-3 py-2 text-sm transition-colors hover:border-accent/60";
  return (
    <nav aria-label="Blog pages" className="mt-12 flex flex-wrap items-center justify-center gap-2">
      {page > 1 ? <Link href={href(page - 1)} rel="prev" className={btn}>← Newer</Link> : <span className={`${btn} opacity-40`}>← Newer</span>}
      {numbers(page, last).map((n, i) =>
        n === "gap"
          ? <span key={`gap${i}`} className="px-1 text-muted">…</span>
          : <Link key={n} href={href(n)} aria-current={n === page ? "page" : undefined} className={`${btn} ${n === page ? "border-accent bg-accent text-[#10161a] font-semibold" : ""}`}>{n}</Link>,
      )}
      {page < last ? <Link href={href(page + 1)} rel="next" className={btn}>Older →</Link> : <span className={`${btn} opacity-40`}>Older →</span>}
    </nav>
  );
}

// One page of the blog: 20 articles, the written ones first, then one per stock.
export default function ArticleList({ page }: { page: number }) {
  const last = pageCount();
  const items = allArticles().slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const [first, ...rest] = page === 1 ? items : [undefined, ...items];
  return (
    <>
      <div className="mx-auto max-w-[1280px] px-6 py-14 md:px-12">
        <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-accent">Blog{page > 1 && ` · Page ${page} of ${last}`}</p>
        <h1 className="font-serif text-5xl font-bold tracking-tight md:text-6xl">The OrderBlocks blog</h1>
        <p className="mt-5 max-w-2xl text-xl text-ink/75">Longer reads on order blocks, liquidity and market breadth, honest tool comparisons, and a page for every stock we scan.</p>

        {first && (
          <Link href={`/articles/${first.slug}`} className="card group mt-10 block p-8 transition-colors hover:border-accent/60">
            <span className="w-fit rounded-full bg-accent/15 px-2.5 py-0.5 text-xs text-accent">{first.topic}</span>
            <h2 className="mt-4 max-w-3xl font-serif text-3xl font-bold tracking-tight underline-offset-4 group-hover:underline md:text-4xl">{first.title}</h2>
            <p className="mt-3 max-w-3xl text-lg text-muted">{first.description}</p>
            <p className="mt-5 text-sm text-muted">{longDate(first.date)} · {readMins(first)} min read</p>
          </Link>
        )}

        <ul className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {rest.map((a) => a && (
            <li key={a.slug}>
              <Link href={`/articles/${a.slug}`} className="card group flex h-full flex-col p-6 transition-colors hover:border-accent/60">
                <span className="w-fit rounded-full bg-accent/15 px-2.5 py-0.5 text-xs text-accent">{a.topic}</span>
                <span className="mt-4 text-xl font-semibold underline-offset-4 group-hover:underline">{a.title}</span>
                <span className="mt-2 line-clamp-3 text-muted">{a.description}</span>
                <span className="mt-auto pt-5 text-sm text-muted">{longDate(a.date)} · {readMins(a)} min read</span>
              </Link>
            </li>
          ))}
        </ul>
        <Pagination page={page} last={last} />
      </div>
      <PageEnd path={href(page)} name={page === 1 ? "Blog" : `Blog, page ${page}`} trail={page === 1 ? [] : [["Blog", "/articles"]]} faq={FAQ} related={["/blog", "/how-it-works", "/scanner", "/order-block-charts", "/market-map", "/trading-journal"]} />
    </>
  );
}
