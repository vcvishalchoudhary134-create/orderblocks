"use client";

import { useEffect, useState, useTransition } from "react";
import { finishOnboarding, logout, saveOnboardingDraft, type Answers, type Message } from "@/app/actions";
import type { MarketNow } from "@/app/api/welcome/route";
import { percent } from "@/lib/format";
import { LogoMark } from "./LogoMark";
import { payWithRazorpay } from "./razorpay";

// One question per screen, grouped into sections with a progress bar. A card on the left fills in as the user
// answers; the panel on the right shows live market facts that fit the question.

type Plan = { id: string; name: string; amount: number; days: number };
type Step = { section: string; title: string; hint?: string };

const STEPS: Step[] = [
  { section: "About you", title: "How long have you been trading?", hint: "So we can explain things at the right level." },
  { section: "About you", title: "What do you trade?", hint: "Pick all that apply." },
  { section: "About you", title: "How do you trade?" },
  { section: "Your desk", title: "What do you want from OrderBlocks?", hint: "Pick all that apply. You can use everything either way." },
  { section: "Your desk", title: "Pick stocks to watch", hint: "They sit at the top of your scanner, and you get an alert when one reaches its zone." },
  { section: "Alerts", title: "How should we tell you?", hint: "Pick all that apply. You can change this later." },
  { section: "Plan", title: "Choose your plan", hint: "OrderBlocks opens once a plan is paid. UPI, card or netbanking; nothing renews by itself." },
];
const SECTIONS = [...new Set(STEPS.map((s) => s.section))];

const EXPERIENCE = [
  { value: "new", label: "Less than a year", hint: "Still learning the basics" },
  { value: "some", label: "1 to 3 years", hint: "I trade most weeks" },
  { value: "pro", label: "More than 3 years", hint: "Trading is a big part of my day" },
];
const MARKETS = ["Stock futures", "Stock options", "Index options", "Cash stocks"];
const STYLES = [
  { value: "intraday", label: "Intraday", hint: "In and out the same day", icon: "M12 7v5l3 2M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18z" },
  { value: "swing", label: "Swing", hint: "Holding for a few days", icon: "M3 17l6-6 4 4 8-8" },
  { value: "both", label: "Both", hint: "Depends on the setup", icon: "M4 12h16M12 4v16" },
];
const GOALS = ["Find the strongest stocks fast", "Order block zones", "Liquidity sweeps", "Alerts at my zones", "Learn to read zones", "Keep a trading journal"];
const ALERTS = [
  { value: "page", label: "On the scanner page", hint: "A note in the corner while it is open" },
  { value: "browser", label: "Browser notifications", hint: "Even when the tab is in the background" },
  { value: "telegram", label: "Telegram", hint: "Live alerts in the members' group (premium)" },
];
const POPULAR = ["RELIANCE", "HDFCBANK", "ICICIBANK", "SBIN", "INFY", "TCS", "BAJFINANCE", "TATAMOTORS", "AXISBANK", "LT", "ADANIENT", "MARUTI"];

const toggle = (list: string[], value: string) => (list.includes(value) ? list.filter((v) => v !== value) : [...list, value]);
const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;

export default function Onboarding({ name, plans, symbols, draft }: {
  name: string;
  plans: Plan[];
  symbols: string[];
  // Saved progress, so a refresh opens the same step with the same answers.
  draft: { step: number; answers: Answers } | null;
}) {
  const fresh: Answers = { experience: "", markets: [], style: "", goals: [], watch: [], alerts: ["page"], plan: plans.some((p) => p.id === "trial") ? "trial" : "monthly" };
  const [step, setStep] = useState(() => Math.min(draft?.step ?? 0, STEPS.length - 1));
  const [direction, setDirection] = useState(1);
  const [answers, setAnswers] = useState<Answers>(() => {
    const restored = { ...fresh, ...draft?.answers };
    // A plan that can no longer be picked (Starter already used) falls back to the default.
    return plans.some((p) => p.id === restored.plan) ? restored : { ...restored, plan: fresh.plan };
  });
  const [market, setMarket] = useState<MarketNow | "none" | null>(null);
  const [saving, start] = useTransition();
  const set = (patch: Partial<Answers>) => setAnswers((a) => ({ ...a, ...patch }));

  // Save progress shortly after each change.
  useEffect(() => {
    const id = setTimeout(() => void saveOnboardingDraft({ step, answers }).catch(() => {}), 400);
    return () => clearTimeout(id);
  }, [step, answers]);

  // Live numbers for the side panel.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    const load = async (tries: number) => {
      const m: MarketNow | null = await fetch("/api/welcome").then((r) => (r.ok ? r.json() : null)).catch(() => null);
      if (stopped) return;
      if (m?.total) setMarket(m);
      // The first candles may still be loading. After a few tries the panel stops waiting.
      else if (tries > 1) timer = setTimeout(() => void load(tries - 1), 4000);
      else setMarket("none");
    };
    void load(4);
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, []);

  const last = STEPS.length - 1;
  const go = (to: number) => {
    setDirection(to > step ? 1 : -1);
    setStep(to);
  };
  // The last step saves the answers, then opens Razorpay right here. Once paid, finishing again leads into the app.
  const [paying, setPaying] = useState(false);
  const [result, setResult] = useState<Message>(null);
  const finish = () => start(async () => {
    await finishOnboarding(answers);
  });
  const pay = () => {
    setPaying(true);
    setResult(null);
    start(async () => {
      try {
        // Goes to the app or the billing page by itself when there is nothing to pay here.
        if ((await finishOnboarding(answers)) === "pay") await payWithRazorpay(answers.plan, { say: setResult, idle: () => setPaying(false), paid: finish });
      } catch (e) {
        setPaying(false);
        throw e;
      }
    });
  };
  const next = () => (step === last ? pay() : go(step + 1));
  // Single-choice screens move on as soon as something is picked.
  const pick = (patch: Partial<Answers>) => {
    set(patch);
    setTimeout(() => go(step + 1), 220);
  };
  const busy = saving || paying;
  const missing = [!answers.experience, !answers.markets.length, !answers.style, !answers.goals.length, false, !answers.alerts.length, false][step];

  const sectionIndex = SECTIONS.indexOf(STEPS[step].section);
  const movers = market && market !== "none" ? [...market.gainers, ...market.losers].map((m) => m.symbol) : [];

  let body: React.ReactNode;
  switch (step) {
    case 0:
      body = <Choices options={EXPERIENCE} value={answers.experience} onPick={(experience) => pick({ experience })} />;
      break;
    case 1:
      body = <Chips options={MARKETS} values={answers.markets} onToggle={(m) => set({ markets: toggle(answers.markets, m) })} />;
      break;
    case 2:
      body = <Choices options={STYLES} value={answers.style} onPick={(style) => pick({ style })} columns={3} />;
      break;
    case 3:
      body = <Chips options={GOALS} values={answers.goals} onToggle={(g) => set({ goals: toggle(answers.goals, g) })} />;
      break;
    case 4:
      body = (
        <StockPicker
          symbols={symbols}
          values={answers.watch}
          suggestions={[...new Set([...movers, ...POPULAR])].filter((s) => symbols.includes(s)).slice(0, 14)}
          onChange={(watch) => set({ watch })}
        />
      );
      break;
    case 5:
      body = (
        <Choices
          options={ALERTS} values={answers.alerts}
          onPick={(a) => {
            set({ alerts: toggle(answers.alerts, a) });
            if (a === "browser" && "Notification" in window && Notification.permission === "default") void Notification.requestPermission();
          }}
        />
      );
      break;
    default:
      body = <Plans plans={plans} value={answers.plan} onPick={(plan) => set({ plan: plan as Answers["plan"] })} />;
  }

  return (
    <div translate="no" className="notranslate relative h-dvh w-full overflow-clip bg-page">
      <div aria-hidden className="pointer-events-none absolute -left-40 -top-40 size-[28rem] rounded-full bg-accent/10 blur-3xl" />
      <div aria-hidden className="pointer-events-none absolute -bottom-40 -right-40 size-[28rem] rounded-full bg-bull/10 blur-3xl" />

      <div className="relative mx-auto flex h-full w-full max-w-6xl flex-col px-4 pt-3 sm:px-6 sm:pt-4">
        <header className="relative flex items-center justify-center">
          {step > 0 && (
            <button onClick={() => go(step - 1)} className="absolute left-0 flex cursor-pointer items-center gap-1 text-sm font-semibold text-muted hover:text-ink">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden><path d="M15 6l-6 6 6 6" /></svg>
              Back
            </button>
          )}
          <span className="flex items-center gap-2">
            <LogoMark size={28} />
            <span className="font-display text-lg font-bold">OrderBlocks</span>
          </span>
          <form action={logout} className="absolute right-0">
            <button className="cursor-pointer text-sm font-semibold text-muted hover:text-ink">Log out</button>
          </form>
        </header>

        {/* One segment per section, filling as its questions are answered. */}
        <div className="mx-auto mt-3 flex w-full max-w-3xl items-center gap-1.5" aria-label={`Question ${step + 1} of ${STEPS.length}`}>
          {SECTIONS.map((s, i) => {
            const inSection = STEPS.flatMap((x, n) => (x.section === s ? [n] : []));
            const fill = i < sectionIndex ? 100 : i === sectionIndex ? ((step - inSection[0] + 1) / inSection.length) * 100 : 0;
            return (
              <div key={s} className="flex flex-1 items-center gap-1.5">
                <span className={`grid size-4 shrink-0 place-items-center rounded-full ${i < sectionIndex ? "text-accent" : i === sectionIndex ? "bg-accent" : "bg-accent/20"}`}>
                  {i < sectionIndex && <Tick />}
                </span>
                <div className="h-2 flex-1 overflow-hidden rounded-full bg-accent/15">
                  <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${fill}%` }} />
                </div>
              </div>
            );
          })}
        </div>
        <p className="mt-1.5 text-center text-xs font-semibold text-muted">{STEPS[step].section} · {step + 1}/{STEPS.length}</p>

        <div className="grid min-h-0 flex-1 gap-6 lg:grid-cols-[16rem_minmax(0,1fr)_16rem] xl:grid-cols-[17rem_minmax(0,1fr)_17rem]">
          <aside className="hidden min-h-0 flex-col justify-center py-4 lg:flex">
            <ProfileCard name={name} answers={answers} step={step} />
          </aside>
          <div className="flex min-h-0 flex-col overflow-y-auto overflow-x-hidden py-4">
            <div key={step} className="my-auto motion-safe:animate-[step-in_.22s_cubic-bezier(.22,1,.36,1)]" style={{ "--from": `${direction * 48}px` } as React.CSSProperties}>
              <h1 className="mx-auto max-w-2xl text-center text-2xl font-bold leading-tight tracking-tight sm:text-3xl">
                {step === 0 ? `Welcome, ${name.split(" ")[0]}. ` : ""}{STEPS[step].title}
              </h1>
              {STEPS[step].hint && <p className="mx-auto mt-2 max-w-xl text-center text-sm text-muted">{STEPS[step].hint}</p>}
              <div className="mt-5">{body}</div>
            </div>
          </div>
          <aside className="hidden min-h-0 flex-col justify-center py-4 lg:flex">
            <Insight step={step} market={market} answers={answers} />
          </aside>
        </div>

        <footer className="shrink-0 pb-4 pt-1">
          <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-1.5">
            {step === last && result && <p role={result.ok ? "status" : "alert"} className={`text-center text-sm ${result.ok ? "text-bull" : "text-bear"}`}>{result.text}</p>}
            {![0, 2].includes(step) && (
              <button
                onClick={next} disabled={missing || busy}
                className={`w-full cursor-pointer rounded-full py-3.5 text-base font-semibold transition ${missing || busy ? "bg-line text-muted" : "bg-accent text-page hover:brightness-110"}`}
              >
                {paying ? "Opening payment…" : saving ? "Saving…" : step === last ? "Continue to payment" : step === 4 && !answers.watch.length ? "Skip for now" : "Continue"}
              </button>
            )}
          </div>
        </footer>
      </div>
    </div>
  );
}

function Tick() {
  return <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M5 12l5 5 9-10" /></svg>;
}

function Choices({ options, value, values, onPick, columns = 1 }: {
  options: { value: string; label: string; hint?: string; icon?: string }[];
  value?: string;
  values?: string[];
  onPick: (value: string) => void;
  columns?: 1 | 3;
}) {
  return (
    <div className={`mx-auto grid w-full gap-2.5 ${columns === 3 ? "max-w-2xl sm:grid-cols-3" : "max-w-xl"}`}>
      {options.map((o) => {
        const active = values ? values.includes(o.value) : value === o.value;
        return (
          <button
            key={o.value} onClick={() => onPick(o.value)} aria-pressed={active}
            className={`w-full cursor-pointer rounded-2xl border-2 px-3 py-3 text-center text-[15px] font-semibold transition-all sm:text-base ${
              active ? "border-accent bg-accent/10" : "border-transparent bg-panel hover:border-accent/30"
            }`}
          >
            <span className="inline-flex items-center gap-2.5">
              {o.icon ? (
                <span className={`grid size-8 place-items-center rounded-xl transition ${active ? "bg-accent text-page" : "bg-accent/10 text-accent"}`}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={o.icon} /></svg>
                </span>
              ) : active ? (
                <span className="text-accent"><Tick /></span>
              ) : null}
              {o.label}
            </span>
            {o.hint && <span className="mt-0.5 block text-xs font-medium text-muted">{o.hint}</span>}
          </button>
        );
      })}
    </div>
  );
}

function Chips({ options, values, onToggle }: { options: string[]; values: string[]; onToggle: (value: string) => void }) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-wrap justify-center gap-2">
      {options.map((o) => {
        const active = values.includes(o);
        return (
          <button
            key={o} onClick={() => onToggle(o)} aria-pressed={active}
            className={`flex cursor-pointer items-center gap-1 rounded-full border-2 px-3.5 py-2 text-sm font-semibold transition-all ${
              active ? "border-accent bg-accent text-page" : "border-line bg-panel hover:border-accent/40"
            }`}
          >
            {active && <Tick />}
            {o}
          </button>
        );
      })}
    </div>
  );
}

function StockPicker({ symbols, values, suggestions, onChange }: { symbols: string[]; values: string[]; suggestions: string[]; onChange: (list: string[]) => void }) {
  const [text, setText] = useState("");
  const add = (raw: string) => {
    const s = raw.trim().toUpperCase();
    if (symbols.includes(s) && !values.includes(s) && values.length < 30) onChange([...values, s]);
    setText("");
  };
  return (
    <div className="mx-auto w-full max-w-xl">
      <div className="flex min-h-14 flex-wrap items-center gap-2 rounded-2xl border border-line bg-panel px-3 py-2 focus-within:border-accent/60">
        {values.map((s) => (
          <button key={s} onClick={() => onChange(values.filter((v) => v !== s))} className="flex cursor-pointer items-center gap-1 rounded-full bg-accent px-3 py-1 text-sm font-semibold text-page" aria-label={`Remove ${s}`}>
            {s} <span aria-hidden>×</span>
          </button>
        ))}
        <input
          list="all-stocks" value={text} placeholder={values.length ? "Add another" : "Type a stock, such as SBIN"} aria-label="Add a stock"
          className="min-w-32 flex-1 bg-transparent px-1 py-1 text-base outline-none placeholder:text-muted"
          onChange={(e) => (symbols.includes(e.target.value.trim().toUpperCase()) ? add(e.target.value) : setText(e.target.value))}
          onKeyDown={(e) => e.key === "Enter" && add(text)}
        />
        <datalist id="all-stocks">{symbols.map((s) => <option key={s} value={s} />)}</datalist>
      </div>
      <p className="mt-4 text-center text-xs font-semibold uppercase tracking-wider text-muted">Strongest today and most traded</p>
      <div className="mt-2 flex flex-wrap justify-center gap-2">
        {suggestions.filter((s) => !values.includes(s)).map((s) => (
          <button key={s} onClick={() => add(s)} className="cursor-pointer rounded-full border-2 border-line bg-panel px-3 py-1.5 text-sm font-semibold hover:border-accent/40">
            + {s}
          </button>
        ))}
      </div>
    </div>
  );
}

function Plans({ plans, value, onPick }: { plans: Plan[]; value: string; onPick: (id: string) => void }) {
  const options = plans;
  const monthly = plans.find((p) => p.id === "monthly");
  return (
    <div className="mx-auto grid w-full max-w-2xl gap-2.5 sm:grid-cols-3">
      {options.map((p) => {
        const active = value === p.id;
        const saving = p.id === "yearly" && monthly ? Math.round((1 - p.amount / ((monthly.amount * 365) / 30)) * 100) : 0;
        return (
          <button
            key={p.id} onClick={() => onPick(p.id)} aria-pressed={active}
            className={`relative flex cursor-pointer flex-col rounded-2xl border-2 p-4 text-left transition-all ${active ? "border-accent bg-accent/10" : "border-transparent bg-panel hover:border-accent/30"}`}
          >
            {saving > 0 && <span className="absolute -top-2.5 right-3 rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold text-page">Save {saving}%</span>}
            <span className="font-semibold">{p.name}</span>
            <span className="mt-1 text-3xl font-bold">{rupees(p.amount)}</span>
            <span className="text-xs text-muted">for {p.days} days, about {rupees(Math.round(p.amount / p.days))}/day</span>
            <span className="mt-3 text-sm text-ink/80">{p.id === "trial" ? "A small start for 30 days. See what it opens on the billing page." : "Every F&O stock and zone, the market map and the journal"}</span>
          </button>
        );
      })}
    </div>
  );
}

const LABELS: Record<string, string> = { new: "Under 1 year", some: "1 to 3 years", pro: "3+ years", intraday: "Intraday", swing: "Swing", both: "Intraday and swing" };

// Fills in as questions are answered, like a desk being set up.
function ProfileCard({ name, answers, step }: { name: string; answers: Answers; step: number }) {
  const rows: [string, string][] = [
    ["Trading for", LABELS[answers.experience] ?? ""],
    ["Trades", answers.markets.join(", ")],
    ["Style", LABELS[answers.style] ?? ""],
    ["Watching", answers.watch.join(", ")],
    ["Alerts", answers.alerts.map((a) => ({ page: "Scanner page", browser: "Browser", telegram: "Telegram" })[a] ?? a).join(", ")],
  ];
  const done = rows.filter(([, v]) => v).length;
  return (
    <div className="rounded-3xl bg-panel p-5 shadow-2xl">
      <div className="flex items-center gap-3">
        <span className="grid size-11 place-items-center rounded-2xl bg-accent text-lg font-bold text-page">{name[0]?.toUpperCase()}</span>
        <span className="min-w-0">
          <span className="block truncate font-semibold">{name}</span>
          <span className="text-xs text-muted">Your desk · {Math.round((step / STEPS.length) * 100)}% set up</span>
        </span>
      </div>
      <dl className="mt-4 space-y-2.5 text-sm">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt className="text-xs text-muted">{k}</dt>
            <dd className={v ? "font-medium" : "text-muted/60"}>{v || "—"}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-line">
        <div className="h-full rounded-full bg-accent transition-all duration-500" style={{ width: `${(done / rows.length) * 100}%` }} />
      </div>
    </div>
  );
}

const PERKS = ["Every F&O stock we scan, both sides", "Order block charts and liquidity levels", "Market map and sectors", "Trading journal and risk tools", "One payment, no autopay"];

// Real numbers from the scanner that fit the current question.
function Insight({ step, market, answers }: { step: number; market: MarketNow | "none" | null; answers: Answers }) {
  const card = (title: string, children: React.ReactNode) => (
    <div className="rounded-3xl bg-panel p-5 shadow-2xl">
      <p className="text-xs font-semibold uppercase tracking-wider text-accent">{title}</p>
      <div className="mt-3 text-sm">{children}</div>
    </div>
  );
  // These two need no market data.
  if (step === 5)
    return card("An alert looks like this", (
      <p className="rounded-xl border-l-4 border-bull bg-page p-3"><b>{answers.watch[0] ?? "SBIN"}</b> reached its demand zone</p>
    ));
  if (step > 5)
    return card("What your plan opens", (
      <ul className="-mx-2 space-y-0.5 text-ink/85">
        {PERKS.map((perk, i) => (
          <li key={perk} className="perk flex items-start gap-2.5 rounded-lg px-2 py-1.5" style={{ "--i": i } as React.CSSProperties}>
            <span className="mt-px grid size-[18px] shrink-0 place-items-center rounded-full bg-accent/15 text-accent">
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path pathLength="1" d="M5 12l5 5 9-10" /></svg>
            </span>
            {perk}
          </li>
        ))}
      </ul>
    ));
  if (!market) return card("Live market", <p className="text-muted">Loading today&apos;s numbers…</p>);
  if (market === "none") return card("Live market", <p className="text-muted">Market numbers are not available right now. You can carry on.</p>);
  const list = (moves: MarketNow["gainers"]) => moves.length ? (
    <ul className="space-y-1.5">
      {moves.map((m) => (
        <li key={m.symbol} className="flex justify-between"><b>{m.symbol}</b><span className={`font-mono ${m.change > 0 ? "text-bull" : "text-bear"}`}>{percent(m.change)}</span></li>
      ))}
    </ul>
  ) : <p className="text-muted">None so far.</p>;
  if (step < 2)
    return card("Right now", (
      <>
        <p className="text-3xl font-bold">{market.total}</p>
        <p className="text-muted">stocks scanned every few minutes</p>
        <p className="mt-3"><span className="text-bull">{market.up} up</span> · <span className="text-bear">{market.down} down</span></p>
      </>
    ));
  return step < 4 ? card("Up the most since the open", list(market.gainers)) : card("Down the most since the open", list(market.losers));
}
