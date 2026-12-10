import Link from "next/link";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import { currentUser } from "@/lib/auth";
import { banner, getSettings } from "@/lib/settings";

// The banner and prices come from the admin dashboard, so these pages are built per request.
export const dynamic = "force-dynamic";

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [promo, user] = await Promise.all([getSettings().then(banner), currentUser()]);
  return (
    <>
      {/* React moves this into <head>: lets feed readers and agents find the blog feed. */}
      <link rel="alternate" type="application/rss+xml" title="OrderBlocks blog" href="/feed.xml" />
      {promo && (
        <Link href={promo.link} className="group block bg-accent px-4 py-2 text-center text-sm font-medium text-[#0e1200]">
          <span className="mr-2 rounded-full bg-black px-2 py-0.5 text-xs font-bold text-accent">NEW</span>
          {promo.text} <span className="font-semibold underline underline-offset-4 group-hover:no-underline">Learn more</span>
        </Link>
      )}
      <SiteHeader signedIn={!!user} />
      <main className="min-h-[60vh]">{children}</main>
      <SiteFooter />
    </>
  );
}
