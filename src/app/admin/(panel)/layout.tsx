import Link from "next/link";
import { adminLogout } from "@/app/actions";
import AdminNav, { AdminTabs } from "@/components/admin/AdminNav";
import UsageLimitsBar from "@/components/admin/UsageLimitsBar";
import { LogoMark } from "@/components/LogoMark";
import { overview } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";
import { issueCount } from "@/lib/issues";

export const metadata = { title: "Admin | OrderBlocks", robots: { index: false, follow: false } };

// Every admin page: its own sidebar, separate from the user app. Only a signed-in admin gets past requireAdmin.
export default async function Layout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const [o, errors] = await Promise.all([overview(), issueCount()]);
  const badges = { Revenue: o.to_check, Feedback: o.open_tickets + o.reviews_waiting, Health: errors };
  return (
    <div className="admin-ui">
      <aside className="fixed inset-y-0 left-0 z-20 hidden w-60 flex-col border-r border-white/10 bg-panel/60 p-3 backdrop-blur-xl md:flex">
        <Link prefetch={false} href="/admin" className="mb-5 flex items-center gap-2.5 px-2 py-1.5">
          <LogoMark size={26} />
          <span className="font-display font-bold">Order<span className="text-accent">Blocks</span></span>
          <span className="ml-auto rounded bg-amber-400/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300">Admin</span>
        </Link>
        <AdminNav badges={badges} />
        <div className="mt-auto border-t border-white/10 pt-3 text-sm">
          <Link prefetch={false} href="/" className="block rounded-lg px-3 py-2 text-muted hover:bg-line/70 hover:text-ink">Open the site ↗</Link>
          <form action={adminLogout}>
            <button className="w-full cursor-pointer rounded-lg px-3 py-2 text-left text-muted hover:bg-bear/15 hover:text-bear">Sign out · {admin.name}</button>
          </form>
        </div>
      </aside>
      <div className="md:pl-60">
        <main className="mx-auto max-w-[1400px] p-4 md:p-6">
          <div className="mb-3 flex items-center justify-between md:hidden">
            <span className="font-display font-bold">Order<span className="text-accent">Blocks</span> <span className="text-xs text-amber-300">Admin</span></span>
            <form action={adminLogout}><button className="btn-quiet text-xs">Sign out</button></form>
          </div>
          <AdminTabs badges={badges} />
          <UsageLimitsBar />
          {children}
        </main>
      </div>
    </div>
  );
}
