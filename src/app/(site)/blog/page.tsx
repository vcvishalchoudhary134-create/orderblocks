import { SHARE } from "@/content/site";
import type { Metadata } from "next";
import Link from "next/link";
import { TradingDay } from "@/components/MoreSections";
import { PageEnd } from "@/components/PageParts";
import { POSTS } from "@/content/posts";

const title = "Order Block Guides: Zones, Liquidity and a Daily Routine | OrderBlocks";
const description = "Free guides to order blocks, supply and demand zones, liquidity and a simple routine for reading NSE F&O stocks. Plain language, no tips.";

export const metadata: Metadata = { title, description, alternates: { canonical: "/blog" }, openGraph: { ...SHARE, title, description, url: "/blog" } };

// The order to read the guides in if you are new.
const START = ["what-is-an-order-block", "how-to-read-the-chart", "what-liquidity-means", "a-daily-routine"];

const FAQ = [
  ["Are the guides free?", "Yes. Every guide on this page is free to read, with or without an account."],
  ["I am new to order blocks. Where do I start?", "Read the four guides under \"Start here\" in order. Together they take about fifteen minutes."],
  ["Are these trading strategies?", "No. They explain how to read zones and the market. They do not tell you what to trade."],
  ["What is the difference between guides and the blog?", "Guides are short and teach one idea each. Blog articles go deeper into a topic."],
] as const;

export default function Page() {
  const topics = [...new Set(POSTS.map((p) => p.topic))];
  const start = START.map((s) => POSTS.find((p) => p.slug === s)!);
  return (
    <>
      <div className="mx-auto max-w-[1280px] px-6 py-14 md:px-12">
        <p className="mb-4 text-xs font-semibold uppercase tracking-[0.18em] text-accent">Learn</p>
        <h1 className="font-serif text-5xl font-bold tracking-tight md:text-6xl">Guides</h1>
        <p className="mt-5 max-w-2xl text-xl text-ink/75">Order blocks, liquidity and a routine for reading the market. Short, plain and free.</p>

        <section className="card mt-10 p-6 md:p-8">
          <h2 className="text-2xl font-semibold">Start here</h2>
          <p className="mt-1 text-muted">New to order blocks? Read these four in order.</p>
          <ol className="mt-6 grid gap-4 md:grid-cols-4">
            {start.map((p, i) => (
              <li key={p.slug}>
                <Link href={`/blog/${p.slug}`} className="group block">
                  <span className="font-mono text-sm text-accent">0{i + 1}</span>
                  <span className="mt-1 block font-semibold underline-offset-4 group-hover:underline">{p.title}</span>
                  <span className="mt-1 block text-sm text-muted">{p.summary}</span>
                </Link>
              </li>
            ))}
          </ol>
        </section>

        {topics.map((topic) => (
          <section key={topic} className="mt-14">
            <h2 className="font-serif text-3xl font-bold tracking-tight">{topic}</h2>
            <ul className="mt-6 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
              {POSTS.filter((p) => p.topic === topic).map((p) => (
                <li key={p.slug}>
                  <Link href={`/blog/${p.slug}`} className="card group flex h-full flex-col p-6 transition-colors hover:border-accent/60">
                    <span className="text-xl font-semibold underline-offset-4 group-hover:underline">{p.title}</span>
                    <span className="mt-2 text-muted">{p.summary}</span>
                    <span className="mt-auto pt-5 text-sm text-accent">Read the guide</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <TradingDay />
      <div className="pt-16" />
      <PageEnd path="/blog" name="Guides" faq={FAQ} related={["/articles", "/how-it-works", "/order-block-charts", "/scanner", "/market-map", "/trading-journal"]} />
    </>
  );
}
