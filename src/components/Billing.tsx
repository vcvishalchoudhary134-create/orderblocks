"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { submitPayment, type Message } from "@/app/actions";
import type { Plan } from "@/lib/settings";
import ActionForm from "./ActionForm";
import { payWithRazorpay } from "./razorpay";
import { useSignedIn } from "./SignedIn";

const inr = (n: number) => `₹${n.toLocaleString("en-IN")}`;
type Current = "free" | "starter" | "pro" | "plus";

const Tick = ({ className }: { className: string }) => (
  <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden className={`mt-0.5 shrink-0 ${className}`}>
    <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);
const Lock = () => (
  <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden className="mt-0.5 shrink-0 text-muted">
    <rect x="5" y="11" width="14" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="2.2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" fill="none" stroke="currentColor" strokeWidth="2.2" />
  </svg>
);
const Icon = ({ d }: { d: string }) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinejoin="round" strokeLinecap="round" aria-hidden><path d={d} /></svg>
);

// Three paid plans in the style of a billing page: Starter (a small 30-day entry plan, with what Pro adds shown locked), Pro (the main plan) and Pro + Telegram,
// with a monthly/yearly switch. With Razorpay keys set, Pay opens Razorpay Checkout (UPI, cards, netbanking) and the plan
// starts as soon as the payment is confirmed. Without them, payment is manual: UPI plus a reference an admin checks.
// On the public pricing section (`preview`) the buttons lead to sign-up, or to the billing page, instead of paying.
export default function Billing({ plans, upi, razorpay, current, until, trialUsed, wanted, payLinks, features, preview, credit = 0 }: {
  plans: Plan[];
  // Rupees off Pro for a Starter plan bought in the last 30 days (src/lib/starter.ts). The server charges the same.
  credit?: number;
  upi: string;
  razorpay: boolean;
  current: Current;
  until: string;
  trialUsed: boolean;
  wanted?: string;
  payLinks: Record<string, string>;
  features: { trial: string[]; trialLocked?: string[]; pro: string[]; plus: string[] };
  preview?: boolean;
}) {
  const signedIn = useSignedIn();
  const link = preview ? (signedIn ? "/checkout" : "/register?next=/checkout") : undefined;
  const by = (id: string) => plans.find((p) => p.id === id)!;
  const due = (p: Plan) => (p.id === "trial" || !credit ? p.amount : Math.max(1, p.amount - credit));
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
  const checkout = (p: Plan) => {
    setBusy(p.id);
    return payWithRazorpay(p.id, { say: setResult, idle: () => setBusy(null), paid: () => router.refresh() });
  };
  // Coming from a link with a plan chosen (?plan=): open its payment straight away, once.
  const opened = useRef(false);
  useEffect(() => {
    if (opened.current || link || !razorpay || current !== "free" || !wanted) return;
    const plan = plans.find((p) => p.id === wanted);
    if (!plan || (plan.id === "trial" && trialUsed)) return;
    const id = setTimeout(() => {
      opened.current = true;
      void checkout(plan);
    }, 0);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- runs once, on arrival
  }, []);
  const choose = (p: Plan) => {
    setChosen(p);
    requestAnimationFrame(() => document.getElementById("pay-panel")?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  const card = (o: {
    key: string; title: string; sub: string; icon: string; tone: string; price: string; per: string; strike?: string;
    perDay?: string; list: string[]; locked?: string[]; badge?: string; hero?: boolean; active: boolean; button: React.ReactNode; note?: string;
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
        {o.locked?.map((t) => <li key={t} className="flex gap-2.5 text-muted/80"><Lock /><span>{t} <span className="text-[11px]">· Pro</span></span></li>)}
      </ul>
      <div className="mt-auto">{o.button}</div>
      {o.note && <p className="mt-2 text-center text-[11px] text-muted">{o.note}</p>}
    </div>
  );

  const pay = (p: Plan, label: string, style: string, off?: string) => link ? (
    <Link href={link} className={`block w-full rounded-xl py-2.5 text-center text-xs font-bold transition ${style}`}>
      {p.id === "trial" ? "Start the 30-day Starter →" : `Choose ${p.tier === "plus" ? "Pro + Telegram" : "Pro"} →`}
    </Link>
  ) : (
    <button
      type="button" onClick={() => (razorpay ? checkout(p) : choose(p))} disabled={!open || !!off || !!busy}
      className={`w-full cursor-pointer rounded-xl py-2.5 text-xs font-bold transition disabled:cursor-not-allowed disabled:opacity-50 ${style}`}
    >
      {!open ? "Payments open soon" : off ?? (busy === p.id ? "Opening Razorpay…" : label)}
    </button>
  );
  const perDay = (p: Plan) => `${inr(Math.round(due(p) / p.days))}/day`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-muted">{link ? "Plans" : "Select your plan"}</h2>
        <div className="flex flex-wrap items-center gap-3">
          {!link && <span className="text-xs text-muted">
            Current plan: <b className={`uppercase ${current === "free" ? "text-ink" : "text-accent"}`}>{current === "plus" ? "Pro + Telegram" : current === "free" ? "No plan yet" : current}</b>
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

      <div className="grid gap-4 pt-2 sm:grid-cols-2 xl:grid-cols-3">
        {card({
          key: "trial", title: "Starter", sub: "A small start: the day's top setups", icon: "M12 8v4l3 2M21 12a9 9 0 11-18 0 9 9 0 0118 0z", tone: "bg-sky-400/15 text-sky-300",
          price: inr(by("trial").amount), per: "/30 days", perDay: perDay(by("trial")), list: features.trial, locked: features.trialLocked, badge: "Try it", active: current === "starter",
          button: pay(by("trial"), `${current === "starter" ? "Add" : "Pay"} ${inr(by("trial").amount)} · 30 days →`, "border border-sky-400/40 text-sky-200 hover:bg-sky-400/10", current === "pro" || current === "plus" ? "Pro is already open" : undefined),
          note: current === "starter" ? "Upgrade to Pro to open every stock, the journal and the tools." : "One-time payment. Ends by itself; buy again any month.",
        })}
        {card({
          key: "pro", title: "Pro", sub: "Every stock, every zone", icon: "M4 18h16M4 15L3 7l5 4 4-6 4 6 5-4-1 8z", tone: "bg-accent text-[#0e1200] shadow-[0_8px_24px_-8px_var(--accent)]",
          price: inr(due(pro)), per: yearly ? "/year" : "/month", strike: credit ? inr(pro.amount) : yearly && proSave > 0 ? inr(Math.round((by("monthly").amount * 365) / 30)) : undefined,
          perDay: perDay(pro), list: features.pro, badge: yearly && proSave > 0 ? `Best value · save ${proSave}%` : "Most popular", hero: true, active: current === "pro",
          button: pay(pro, `${current === "pro" ? "Add" : "Pay"} ${inr(due(pro))} · ${pro.days} days →`, "btn text-sm shadow-[0_10px_30px_-12px_var(--accent)]", current === "plus" ? "Included in your plan" : undefined),
          note: credit ? `Your ${inr(credit)} Starter payment is taken off. Pro starts today.` : razorpay ? "One-time payment by UPI, card or netbanking. No autopay." : "One-time UPI payment. No autopay.",
        })}
        {card({
          key: "plus", title: "Pro + Telegram", sub: "Pro plus the members' group", icon: "M21 4L3 11l6 2 2 6 3-4 5 4 2-15zM9 13l9-6", tone: "bg-violet-400/15 text-violet-300",
          price: inr(due(plus)), per: yearly ? "/year" : "/month", strike: credit ? inr(plus.amount) : yearly && plusSave > 0 ? inr(Math.round((by("plus").amount * 365) / 30)) : undefined,
          perDay: perDay(plus), list: features.plus, active: current === "plus",
          button: pay(plus, `${current === "plus" ? "Add" : "Pay"} ${inr(due(plus))} · ${plus.days} days →`, "border border-violet-400/40 text-violet-200 hover:bg-violet-400/10"),
          note: razorpay ? "One-time payment by UPI, card or netbanking. No autopay." : "One-time UPI payment. No autopay.",
        })}
      </div>

      {chosen && upi && !razorpay && (
        <div id="pay-panel" className="scroll-mt-4 rounded-3xl border border-accent/30 bg-white/[0.03] p-5 md:p-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold">
              Pay for {chosen.id === "trial" ? `Starter · ${chosen.days} days` : chosen.tier === "plus" ? `Pro + Telegram · ${chosen.days} days` : `Pro · ${chosen.days} days`} ·{" "}
              <span className="font-mono text-accent">{inr(due(chosen))}</span>
            </h2>
            <button type="button" onClick={() => setChosen(null)} className="cursor-pointer text-xs text-muted hover:text-ink">Cancel</button>
          </div>
          <ActionForm action={submitPayment} button="I have paid" className="mt-5">
            <input type="hidden" name="plan" value={chosen.id} />
            <p className="flex items-center gap-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-muted"><span className="grid size-6 place-items-center rounded-md bg-accent/15 text-xs text-accent">1</span>Pay {inr(due(chosen))} by UPI</p>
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
