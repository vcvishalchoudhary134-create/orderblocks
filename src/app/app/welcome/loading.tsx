import { CandleLoader } from "@/components/Quotes";

// The welcome questions have no menu, so neither does their loading screen.
export default function Loading() {
  return <main className="grid min-h-dvh place-items-center" aria-busy="true"><CandleLoader /></main>;
}
