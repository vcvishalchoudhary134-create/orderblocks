import Link from "next/link";
import SiteFooter from "@/components/SiteFooter";
import SiteHeader from "@/components/SiteHeader";
import { banner, getSettings } from "@/lib/settings";

// Built once and served from the CDN, then refreshed at most daily. Saving the settings or a review in the admin
// panel refreshes them at once (revalidatePath). Nothing here may read cookies: that would undo the caching.
export const revalidate = 86400;

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const promo = banner(await getSettings());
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
      <SiteHeader />
      <main className="min-h-[60vh]">{children}</main>
      <SiteFooter />
    </>
  );
}
