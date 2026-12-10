"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { confirmRazorpay, startRazorpay, submitPayment, type Message } from "@/app/actions";
import type { Plan } from "@/lib/settings";
import ActionForm from "./ActionForm";

type RzpResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RzpInstance = { open: () => void; on: (event: "payment.failed", f: (e: { error?: { description?: string } }) => void) => void };
declare global {
  interface Window { Razorpay?: new (options: object) => RzpInstance }
}

// Razorpay Checkout's script, loaded the first time someone clicks Pay.
const loadCheckout = () =>
  new Promise<boolean>((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
type Current = "free" | "pro" | "plus";

const Tick = ({ className }: { className: string }) => (
  <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden className={`mt-0.5 shrink-0 ${className}`}>
    <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Icon = ({ d }: { d: string }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round" strokeLinecap="round" aria-hidden><path d={d} /></svg>
);

// Four plans in the style of a billing page: Free, a one-time Starter week, Pro (the main plan) and Pro + Telegram,
// with a monthly/yearly switch. With Razorpay keys set, Pay opens Razorpay Checkout (UPI, cards, netbanking) and the plan
// starts as soon as the payment is confirmed. Without them, payment is manual: UPI plus a reference an admin checks.
// On the public pricing section `link` is set: the buttons lead there (sign up, or the billing page) instead of paying.
export default function Billing({ plans, upi, razorpay, current, until, trialUsed, wanted, payLinks, features, link }: {
  plans: Plan[];
  upi: string;
  razorpay: boolean;
  current: Current;
  until: string;
  trialUsed: boolean;
  wanted?: string;
  payLinks: Record<string, string>;
  features: { free: string[]; trial: string[]; pro: string[]; plus: string[] };
  link?: string;
}) {
  const by = (id: string) => plans.find((p) => p.id === id)!;
  const [cycle, setCycle] = useState<"monthly" | "yearly">(wanted?.endsWith("yearly") ? "yearly" : "monthly");
  const [chosen, setChosen] = useState<Plan | null>(null);
  const yearly = cycle === "yearly";
  const pro = by(yearly ? "yearly" : "monthly");
  const plus = by(yearly ? "plus-yearly" : "plus");
  // Yearly saving against twelve months of the monthly price, shown only when there is one.
  const save = (month: number, year: number) => Math.round((1 - year / ((month * 365) / 30)) * 100);
  const proSave = save(by("monthly").amount, by("yearly").amount);
  const plusSave = save(by("plus").amount, by("plus-yearly").amount);
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [result, setResult] = useState<Message>(null);
  const open = !!upi || razorpay;
  const checkout = async (p: Plan) => {
    setBusy(p.id);
    setResult(null);
    const order = await startRazorpay(p.id);
    if (!("order" in order) || !order.order) {
      setResult({ ok: false, text: order.error ?? "Could not start the payment." });
      return setBusy(null);
    }
    if (!(await loadCheckout()) || !window.Razorpay) {
      setResult({ ok: false, text: "Razorpay did not load. Check your connection and try again." });
      return setBusy(null);
    }
    const rzp = new window.Razorpay({
      key: order.key, order_id: order.order, amount: order.amount, currency: "INR",
      name: "OrderBlocks", description: order.plan, prefill: { name: order.name, email: order.email }, theme: { color: "#c8f135" },
      handler: async (r: RzpResponse) => {
        setResult({ ok: true, text: "Confirming your payment…" });
        const message = await confirmRazorpay(r.razorpay_order_id, r.razorpay_payment_id, r.razorpay_signature);
        setResult(message);
        setBusy(null);
        if (message?.ok) router.refresh();
      },
      modal: { ondismiss: () => setBusy(null) },
    });
    rzp.on("payment.failed", (e) => setResult({ ok: false, text: e.error?.description ?? "The payment failed. No money was taken." }));
    rzp.open();
  };
  const choose = (p: Plan) => {
    setChosen(p);
    requestAnimationFrame(() => document.getElementById("pay-panel")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const card = (o: {
    key: string; title: string; sub: string; icon: string; tone: string; price: string; per: string; strike?: string;
    perDay?: string; list: string[]; badge?: string; hero?: boolean; active: boolean; button: React.ReactNode; note?: string;
  }) => (
    <div
      key={o.key}
      className={`relative flex flex-col rounded-3xl border bg-white/[0.03] p-5 transition ${o.hero ? "border-2 border-accent/60 bg-linear-to-b from-accent/[0.09] to-white/[0.02] shadow-[0_30px_80px_-40px_var(--accent)]" : o.active ? "border-white/30" : "border-white/10 hover:border-white/20"}`}
    >
      {o.active ? (
        <span className="absolute -top-2.5 right-4 rounded-full bg-white/90 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-black">Current plan</span>
      ) : o.badge ? (
        <span className={`absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-3 py-0.5 text-[10px] font-black uppercase tracking-wider ${o.hero ? "bg-linear-to-r from-amber-300 to-amber-400 text-black" : "bg-sky-400 text-black"}`}>{o.badge}</span>
      ) : null}
      <div className={`grid size-9 place-items-center rounded-xl ${o.tone}`}><Icon d={o.icon} /></div>
      <h3 className="mt-3 font-semibold">{o.title}</h3>
      <p className="text-xs text-muted">{o.sub}</p>
      <div className="my-4">
        <p className="flex flex-wrap items-baseline gap-x-1.5">
          <b className={`font-mono text-3xl ${o.hero ? "text-accent" : ""}`}>{o.price}</b>
          <span className="text-xs text-muted">{o.per}</span>
          {o.strike && <span className="text-xs text-muted line-through">{o.strike}</span>}
        </p>
        {o.perDay && <span className="mt-2 inline-block rounded-full bg-bull/15 px-2 py-0.5 font-mono text-[11px] font-bold text-bull">{o.perDay}</span>}
      </div>
      <ul className="mb-5 space-y-2 text-[13px]">
        {o.list.map((t, i) => <li key={t} className={`flex gap-2.5 ${i === 0 && o.hero ? "font-semibold" : "text-ink/85"}`}><Tick className={o.hero ? "text-accent" : "text-muted"} />{t}</li>)}
      </ul>
      <div className="mt-auto">{o.button}</div>
      {o.note && <p className="mt-2 text-center text-[11px] text-muted">{o.note}</p>}
    </div>
  );

  const pay = (p: Plan, label: string, style: string, off?: string) => link ? (
    <Link href={link} className={`block w-full rounded-xl py-2.5 text-center text-xs font-bold transition ${style}`}>
      {p.id === "trial" ? "Start the 7-day Starter →" : `Choose ${p.tier === "plus" ? "Pro + Telegram" : "Pro"} →`}
    </Link>
  ) : (
    <button
      type="button" onClick={() => (razorpay ? checkout(p) : choose(p))} disabled={!open || !!off || !!busy}
      className={`w-full cursor-pointer rounded-xl py-2.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${style}`}
    >
      {!open ? "Payments open soon" : off ?? (busy === p.id ? "Opening Razorpay…" : label)}
    </button>
  );
  const perDay = (p: Plan) => `${inr(Math.round(p.amount / p.days))}/day`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{link ? "Plans" : "Select your plan"}</h2>
        <div className="flex flex-wrap items-center gap-3">
          {!link && <span className="text-xs text-muted">
            Current plan: <b className={`uppercase ${current === "free" ? "text-ink" : "text-accent"}`}>{current === "plus" ? "Pro + Telegram" : current}</b>
            {until && <span className="ml-1">until {until}</span>}
          </span>}
          <div className="inline-flex rounded-lg border border-white/10 bg-white/[0.03] p-0.5 text-xs">
            {(["monthly", "yearly"] as const).map((c) => (
              <button
                key={c} type="button" aria-pressed={cycle === c} onClick={() => setCycle(c)}
                className="cursor-pointer rounded-md px-3 py-1.5 font-semibold capitalize text-muted transition hover:text-ink aria-pressed:bg-white/10 aria-pressed:text-ink"
              >
                {c}{c === "yearly" && proSave > 0 && <span className="ml-1.5 rounded-full bg-accent/15 px-1.5 text-[10px] text-accent">−{proSave}%</span>}
              </button>
            ))}
          </div>
        </div>
      </div>

      {result && (
        <p role={result.ok ? "status" : "alert"} className={`rounded-xl border px-4 py-3 text-sm ${result.ok ? "border-bull/30 bg-bull/10 text-bull" : "border-bear/30 bg-bear/10 text-bear"}`}>
          {result.text}
        </p>
      )}

      <div className="grid gap-4 pt-2 sm:grid-cols-2 xl:grid-cols-4">
        {card({
          key: "free", title: "Free", sub: "Try the scanner at no cost", icon: "M13 2L4 14h7l-1 8 9-12h-7z", tone: "bg-white/[0.07]",
          price: "₹0", per: yearly ? "/year" : "/month", list: features.free, active: !link && current === "free",
          button: link
            ? <Link href={link} className="block w-full rounded-xl bg-white/[0.06] py-2.5 text-center text-xs font-bold text-ink transition hover:bg-white/10">Start free →</Link>
            : <button disabled className="w-full rounded-xl bg-white/[0.06] py-2.5 text-xs font-bold text-muted">{current === "free" ? "Active" : "Included"}</button>,
        })}
        {card({
          key: "trial", title: "Starter", sub: "Every Pro feature for a week", icon: "M12 8v4l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z", tone: "bg-sky-400/15 text-sky-300",
          price: inr(by("trial").amount), per: "/7 days", perDay: perDay(by("trial")), list: features.trial, badge: "Try it", active: false,
          button: pay(by("trial"), `Pay ${inr(by("trial").amount)} · 7 days →`, "border border-sky-400/40 text-sky-200 hover:bg-sky-400/10", trialUsed ? "Already used" : current !== "free" ? "You're on a paid plan" : undefined),
          note: "Once per account. Ends by itself.",
        })}
        {card({
          key: "pro", title: "Pro", sub: "Every stock, every zone", icon: "M4 18h16M4 15L3 7l5 4 4-6 4 6 5-4-1 8z", tone: "bg-accent text-[#0e1200] shadow-[0_8px_24px_-8px_var(--accent)]",
          price: inr(pro.amount), per: yearly ? "/year" : "/month", strike: yearly && proSave > 0 ? inr(Math.round((by("monthly").amount * 365) / 30)) : undefined,
          perDay: perDay(pro), list: features.pro, badge: yearly && proSave > 0 ? `Best value · save ${proSave}%` : "Most popular", hero: true, active: current === "pro",
          button: pay(pro, `${current === "pro" ? "Add" : "Pay"} ${inr(pro.amount)} · ${pro.days} days →`, "btn text-sm shadow-[0_10px_30px_-12px_var(--accent)]", current === "plus" ? "Included in your plan" : undefined),
          note: razorpay ? "One-time payment by UPI, card or netbanking. No autopay." : "One-time UPI payment. No autopay.",
        })}
        {card({
          key: "plus", title: "Pro + Telegram", sub: "Pro plus the members' group", icon: "M21 4L3 11l6 2 2 6 3-4 5 4 2-15zM9 13l9-6", tone: "bg-violet-400/15 text-violet-300",
          price: inr(plus.amount), per: yearly ? "/year" : "/month", strike: yearly && plusSave > 0 ? inr(Math.round((by("plus").amount * 365) / 30)) : undefined,
          perDay: perDay(plus), list: features.plus, active: current === "plus",
          button: pay(plus, `${current === "plus" ? "Add" : "Pay"} ${inr(plus.amount)} · ${plus.days} days →`, "border border-violet-400/40 text-violet-200 hover:bg-violet-400/10"),
          note: razorpay ? "One-time payment by UPI, card or netbanking. No autopay." : "One-time UPI payment. No autopay.",
        })}
      </div>

      {chosen && upi && !razorpay && (
        <div id="pay-panel" className="scroll-mt-4 rounded-3xl border border-accent/30 bg-white/[0.03] p-5 md:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">
              Pay for {chosen.id === "trial" ? "Starter · 7 days" : chosen.tier === "plus" ? `Pro + Telegram · ${chosen.days} days` : `Pro · ${chosen.days} days`} ·{" "}
              <span className="font-mono text-accent">{inr(chosen.amount)}</span>
            </h2>
            <button type="button" onClick={() => setChosen(null)} className="cursor-pointer text-xs text-muted hover:text-ink">Cancel</button>
          </div>
          <ActionForm action={submitPayment} button="I have paid" className="mt-5">
            <input type="hidden" name="plan" value={chosen.id} />
            <p className="flex items-center gap-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-muted"><span className="grid size-6 place-items-center rounded-md bg-accent/15 text-xs text-accent">1</span>Pay {inr(chosen.amount)} by UPI</p>
            <div className="mt-3 flex flex-wrap items-center gap-3 rounded-2xl border border-white/10 bg-black/20 px-4 py-3">
              <span className="text-sm text-muted">Send it to</span>
              <b className="select-all font-mono">{upi}</b>
              <a href={payLinks[chosen.id]} className="ml-auto text-sm text-accent underline underline-offset-4 md:hidden">Open UPI app</a>
            </div>
            <label className="mt-6 block">
              <span className="flex items-center gap-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-muted"><span className="grid size-6 place-items-center rounded-md bg-accent/15 text-xs text-accent">2</span>Enter the 12-digit UPI reference number</span>
              <input name="reference" inputMode="numeric" pattern="\d{12}" required title="12 digits" className="field font-normal" />
            </label>
          </ActionForm>
        </div>
      )}
    </div>
  );
}
