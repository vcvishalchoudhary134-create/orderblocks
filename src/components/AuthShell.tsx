import Link from "next/link";
import { LogoMark } from "./LogoMark";
import ShotSlider from "./ShotSlider";
import { SITE, STOCK_COUNT } from "@/content/site";

const SLIDES = [
  { src: "/shots/app-scanner.jpg", title: "The whole F&O list at a glance", text: `${STOCK_COUNT} stocks scanned about every 2 minutes, strongest first.` },
  { src: "/shots/app-zone.jpg", title: "Zones and sweeps on every chart", text: "Order block zones and liquidity sweeps, drawn the same way every time." },
  { src: "/shots/app-home.jpg", title: "Your market in one screen", text: "Market breadth, top setups and sector strength." },
  { src: "/shots/app-journal.jpg", title: "Journal and risk tools", text: "Log trades, track net P&L after charges, and size positions." },
];

// Sign-in and sign-up pages: what OrderBlocks does on the left, the form in a glass card on the right.
export default function AuthShell({ kicker, title, accent, lead, heading, sub, children }: {
  kicker: string;
  title: string;
  accent: string;
  lead: string;
  heading: string;
  sub: string;
  children: React.ReactNode;
}) {
  return (
    <div className="relative mx-auto grid w-full max-w-6xl items-center min-h-dvh gap-12 px-4 py-6 lg:grid-cols-[1.15fr_1fr]">
      <div className="hidden lg:block">
        <div className="flex items-center gap-3">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <LogoMark />
            <span className="font-display text-xl font-bold">{SITE.name}</span>
          </Link>
          <span className="rounded-full border border-accent/30 bg-accent/10 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-[0.16em] text-accent">{kicker}</span>
        </div>
        <p className="mt-4 max-w-xl text-ink/70">
          <span className="mr-2 font-serif text-3xl font-medium text-ink">{title} <span className="text-accent">{accent}</span></span>
          {lead}
        </p>
        <div className="mt-6"><ShotSlider slides={SLIDES} /></div>
        <p className="mt-4 text-xs text-muted">Analysis only: we never place orders or ask for broker logins.</p>
      </div>

      <div className="auth-card !my-0 w-full max-w-md text-sm [&_.field]:py-2.5 justify-self-center lg:justify-self-end">
        <Link href="/" className="mb-4 flex items-center justify-center gap-2 lg:hidden"><LogoMark /><span className="font-display text-lg font-bold">{SITE.name}</span></Link>
        <div className="mb-5 text-center">
          <h1 className="font-serif text-3xl font-medium">{heading}</h1>
          <p className="mt-1 text-sm text-muted">{sub}</p>
        </div>
        {children}
      </div>
    </div>
  );
}
