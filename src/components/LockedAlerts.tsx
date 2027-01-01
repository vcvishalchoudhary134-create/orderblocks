import Link from "next/link";
import type { MemberAlert } from "@/lib/member-alerts";
import { AlertLayout, AlertTable, DaySummary } from "./AlertList";

// The alerts page for everyone without Pro + Telegram: the same look, blurred behind a lock. Every stock, price
// and number here is made up; no real alert leaves the server.
const AT = Date.UTC(2027, 0, 1, 9, 40);
const KINDS = [["AAAAAA", "bull", "held"], ["BBBBBBBB", "bear", null], ["CCCCC", "bull", "held"], ["DDDDDDD", "bear", "broke"]] as const;
const SAMPLE: MemberAlert[] = Array.from({ length: 16 }, (_, i) => {
  const [symbol, side, result] = KINDS[i % KINDS.length];
  return {
    id: i + 1, at: AT - i * 1_260_000, symbol, side, result, kind: "zone",
    text: `reached its ${side === "bull" ? "demand" : "supply"} zone 0,000.00 – 0,000.00`, detail: "+0.00% · strength 00",
  };
});
const DAY = { day: "", alerts: 0, held: 0, broke: 0 };

export default function LockedAlerts() {
  return (
    <div className="relative flex flex-col overflow-hidden max-lg:h-[calc(100dvh-9rem)] lg:min-h-0 lg:flex-1">
      <div aria-hidden inert className="pointer-events-none flex select-none flex-col blur-[6px] lg:min-h-0 lg:flex-1">
        <AlertLayout side={<>
          <div className="h-44 rounded-xl border border-white/10 bg-white/[0.05]" />
          <div className="rounded-xl border border-white/10 bg-white/[0.05] max-lg:hidden lg:flex-1" />
        </>}>
          <DaySummary label="Today" day={DAY} all={[DAY]} alerts={SAMPLE} />
          <AlertTable alerts={SAMPLE} />
        </AlertLayout>
      </div>
      <div className="absolute inset-0 grid place-items-center p-4">
        <section className="w-full max-w-sm rounded-2xl border border-violet-400/40 bg-[#0e1418]/95 p-6 text-center shadow-2xl">
          <span aria-hidden className="mx-auto grid size-11 place-items-center rounded-full bg-violet-400/15 text-violet-300">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3" /></svg>
          </span>
          <h2 className="mt-3 font-display text-lg font-bold">Access locked</h2>
          <p className="mt-1 text-sm text-muted">Alerts for the stocks you pick, their history and the success rate come with Pro + Telegram.</p>
          <Link href="/checkout?plan=plus" className="btn mt-4 inline-block px-5 py-2.5 text-sm">Unlock alerts</Link>
        </section>
      </div>
    </div>
  );
}
