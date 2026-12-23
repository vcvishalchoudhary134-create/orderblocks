import { CandleLoader } from "./Quotes";

// The empty menu bar, so it does not blink away while the next page loads (each page brings its own).
export const MenuPlaceholder = () => (
  <div aria-hidden className="fixed inset-x-0 bottom-0 z-20 h-14 border-t border-white/10 bg-panel/60 md:inset-y-0 md:right-auto md:h-auto md:w-[64px] md:border-r md:border-t-0" />
);

// Shown at once when a menu link is clicked, until the page is ready on the server.
export default function AppLoading() {
  return (
    <>
      <MenuPlaceholder />
      <main className="pb-20 md:pb-0 md:pl-[64px]" aria-busy="true">
        <header className="flex items-center gap-4 border-b border-white/10 px-4 py-2.5 min-h-12">
          <div className="skeleton h-6 w-40" />
          <div className="skeleton ml-auto h-7 w-28 rounded-full" />
        </header>
        <div className="grid min-h-[70dvh] place-items-center p-6">
          <div className="text-center">
            <CandleLoader className="mx-auto" />
            <p role="status" className="mt-4 text-sm text-muted">Loading…</p>
          </div>
        </div>
      </main>
    </>
  );
}
