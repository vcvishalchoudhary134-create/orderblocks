import { SITE } from "@/content/site";
import { currentUser } from "@/lib/auth";
import { planFeatures } from "@/lib/plan-features";
import { razorpayReady } from "@/lib/razorpay";
import { allPlans, getSettings } from "@/lib/settings";
import Billing from "./Billing";

const heading = "font-serif font-bold tracking-tight";

// Every plan with the admin's prices, drawn like the billing page in the app. On the home page and on /pricing.
export default async function PricingSection({ title = "h2" }: { title?: "h1" | "h2" }) {
  const [settings, user] = await Promise.all([getSettings(), currentUser()]);
  const Title = title;
  return (
    <section id="pricing" className="glow-pricing relative px-6 md:px-12 py-24">
        <div className="relative mx-auto max-w-6xl">
          <p className="text-center text-xs font-semibold uppercase tracking-[0.18em] text-accent">Pricing</p>
          <Title className={`${heading} mt-3 text-center text-4xl md:text-6xl`}>Simple pricing</Title>
          <p className="mt-4 text-center text-lg text-ink/70">
            {settings.paidOnly ? "Free accounts see the top 3 on each side. Premium shows everything." : "Every account has full access for now."}
          </p>
          {/* The same plans as the billing page inside the app; here the buttons lead to sign-up or checkout. */}
          <div className="mt-12 text-left">
            <Billing
              plans={allPlans(settings)} upi={settings.upi} razorpay={razorpayReady()} current="free" until="" trialUsed={false}
              payLinks={{}} features={planFeatures(settings)} link={user ? "/checkout" : "/register?next=/checkout"}
            />
          </div>
          <ul className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-sm text-ink/70">
            {[razorpayReady() ? "UPI, card or netbanking" : "Pay by UPI", "No auto-renew", `${SITE.refundDays}-day refund`].map((t) => (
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
