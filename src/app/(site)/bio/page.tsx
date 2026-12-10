import Link from "next/link";
import { SITE } from "@/content/site";

export const metadata = { title: "Links | OrderBlocks" };

const LINKS = [["Create free account", "/register"], ["What is an order block?", "/blog/what-is-an-order-block"], ["All guides", "/blog"], ["Pricing", "/#pricing"], ["About", "/about"]];

export default function Page() {
  return (
    <div className="mx-auto max-w-sm px-4 py-16 text-center">
      <h1 className="font-display text-4xl font-bold">{SITE.name}</h1>
      <p className="mt-2 text-muted">Order block analysis for F&amp;O stocks</p>
      <ul className="mt-8 space-y-3">
        {LINKS.map(([label, href]) => (
          <li key={href}><Link href={href} className="card block rounded-2xl px-4 py-3 font-medium hover:border-accent/60">{label}</Link></li>
        ))}
      </ul>
    </div>
  );
}
