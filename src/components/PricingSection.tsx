import Link from "next/link";
import { SITE, STOCK_COUNT } from "@/content/site";
import { getSettings, plansFrom, rupees, yearlySaving } from "@/lib/settings";
import { Check } from "./Phone";

const heading = "font-serif font-bold tracking-tight";

// The two Pro plans with the admin's prices. On the home page and on /pricing.
export default async function PricingSection({ title = "h2" }: { title?: "h1" | "h2" }) {
  const settings = await getSettings();
  const plans = plansFrom(settings);
  const saving = yearlySaving(settings);
  const start = settings.upi ? "/checkout" : "/register";
  const Title = title;
  return (
    <section id="pricing" className="glow-pricing relative px-6 md:px-12 py-24">
        <div className="relative mx-auto max-w-4xl">
          <p className="text-center text-xs font-semibold uppercase tracking-[0.18em] text-accent">Pricing</p>
          <Title className={`${heading} mt-3 text-center text-4xl md:text-6xl`}>Simple pricing</Title>
          <p className="mt-4 text-center text-lg text-ink/70">
            {settings.paidOnly ? "Free accounts see the top 3 on each side. Premium shows everything." : "Every account has full access for now."}
          </p>
          <div className="mt-12 grid items-stretch gap-6 md:grid-cols-2">
            {plans.map((p) => {
              const best = p.id === "yearly";
              return (
                <div
                  key={p.id}
                  className={`card reveal flex flex-col p-8 md:p-10 ${best ? "bg-linear-to-b from-accent/[0.12] to-transparent shadow-[0_30px_80px_-30px_black,0_0_90px_-35px_var(--accent)] ring-1 ring-accent/70" : ""}`}
                >
                  <div className="flex items-center justify-between">
                    <h3 className={`text-sm font-semibold uppercase tracking-[0.18em] ${best ? "text-accent" : "text-ink/70"}`}>{p.name}</h3>
                    {best && saving > 0 && <span className="rounded-full bg-accent px-3 py-1 text-xs font-bold text-[#0e1200]">Save {saving}%</span>}
                  </div>
                  <p className="mt-6 flex items-baseline gap-2">
                    <b className="font-serif text-6xl font-bold tracking-tight">{rupees(p.amount)}</b>
                    <span className="text-ink/60">/ {p.days} days</span>
                  </p>
                  <p className="mt-3 text-sm text-ink/60">
                    <span className="mr-2 rounded-full bg-white/[0.07] px-2.5 py-1 font-mono text-ink">{rupees(Math.round(p.amount / p.days))}/day</span>
                    Does not renew by itself.
                  </p>
                  <ul className="mt-8 space-y-3.5 text-[15px]">
                    {[`All ${STOCK_COUNT} stocks, both sides`, "Order block charts and liquidity levels", "Market map and sectors", "Trading journal", "Works on phone and computer"].map((t) => (
                      <li key={t} className="flex items-center gap-3"><Check />{t}</li>
                    ))}
                  </ul>
                  <Link
                    href={start}
                    className={`group mt-10 inline-flex items-center justify-center gap-2 py-3.5 text-base ${best ? "btn shadow-[0_10px_40px_-14px_var(--accent)]" : "btn-ghost"}`}
                  >
                    {settings.upi ? `Choose ${p.name.toLowerCase()}` : "Create free account"}
                    <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden className="transition-transform group-hover:translate-x-1"><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                  </Link>
                </div>
              );
            })}
          </div>
          <ul className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-ink/70">
            {["Pay by UPI", "No auto-renew", `${SITE.refundDays}-day refund`].map((t) => (
              <li key={t} className="flex items-center gap-2">
                <span aria-hidden className="size-1.5 rounded-full bg-accent" />
                {t}
              </li>
            ))}
          </ul>
        </div>
      </section>
  );
}
