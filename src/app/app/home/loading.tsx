import { MenuPlaceholder } from "@/components/AppLoading";
import { CandleLoader, RotatingQuote } from "@/components/Quotes";

// Shown while the home page is prepared on the server: the same shape as the dashboard,
// with a quote in the middle so the wait has something to read.
export default function Loading() {
  return (
    <>
    <MenuPlaceholder />
    <main className="pb-20 md:pb-0 md:pl-[64px]" aria-busy="true">
      <header className="flex items-center gap-4 border-b border-white/10 px-5 py-2 min-h-12 lg:px-8">
        <div className="skeleton h-7 w-56" />
        <div className="skeleton h-4 w-36 max-sm:hidden" />
        <div className="skeleton ml-auto h-7 w-28 rounded-full" />
      </header>
      <div className="skeleton h-9 rounded-none border-b border-line" />

      <div className="grid gap-5 p-5 lg:px-8 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <section className="glass relative grid min-h-[26rem] place-items-center overflow-hidden rounded-2xl border p-8">
          <div aria-hidden className="pointer-events-none absolute -left-20 -top-24 size-72 rounded-full bg-bear/15 blur-3xl" />
          <div aria-hidden className="pointer-events-none absolute -right-20 -top-24 size-72 rounded-full bg-bull/15 blur-3xl" />
          <div className="relative max-w-xl text-center">
            <CandleLoader className="mx-auto" />
            <p className="mt-4 text-sm text-muted">Opening your dashboard…</p>
            <RotatingQuote className="mt-8" />
          </div>
        </section>
        <aside className="space-y-4">
          <div className="skeleton h-32 rounded-2xl" />
          <div className="skeleton h-28 rounded-2xl" />
          <div className="skeleton h-64 rounded-2xl" />
        </aside>
        <div className="grid gap-5 xl:col-span-2 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
          <div className="skeleton h-80 rounded-2xl" />
          <div className="skeleton h-80 rounded-2xl" />
        </div>
      </div>
    </main>
    </>
  );
}
