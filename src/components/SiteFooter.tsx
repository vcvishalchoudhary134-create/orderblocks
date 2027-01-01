import Link from "next/link";
import { SITE, SOCIAL } from "@/content/site";
import CookieSettingsLink from "./CookieSettingsLink";
import Logo from "./Logo";

const COLUMNS = [
  ["Product", [["Live scanner", "/scanner"], ["Order block charts", "/order-block-charts"], ["Strength board", "/strength-board"], ["Market map", "/market-map"], ["Pricing", "/pricing"], ["Trading journal", "/trading-journal"]]],
  ["Learn", [["All guides", "/blog"], ["Blog", "/articles"], ["What is an order block?", "/blog/what-is-an-order-block"], ["Trading strategy", "/articles/order-block-trading-strategy"], ["हिंदी में सीखें", "/articles/order-block-trading-in-hindi"], ["F&O stocks list", "/articles/nse-fno-stock-list-explained"], ["How a zone is found", "/how-it-works"], ["Updates", "/updates"]]],
  ["Company", [["About", "/about"], ["Contact", "/contact"], ["Reviews", "/testimonials"], ["Sign in", "/login"], ["Create account", "/register"]]],
  ["Legal", [["Terms", "/terms"], ["Privacy", "/privacy"], ["Refunds", "/refund-policy"], ["Disclaimer", "/disclaimer"], ["Disclosures", "/disclosures"], ["Cookie policy", "/cookie-policy"]]],
] as const;

// Simple outline logos, drawn in a 24px box.
const ICONS = {
  whatsapp: "M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3zm-3 5c.3 0 .6 0 .8.5l.8 1.8c.1.3 0 .5-.2.7l-.5.6c.6 1.3 1.7 2.4 3 3l.6-.5c.2-.2.5-.3.7-.2l1.8.8c.4.2.5.5.5.8 0 1.1-1 2-2.2 2C9.6 17.5 6.5 14.4 6.5 10.7 6.5 9.4 7.6 8 9 8z",
  phone: "M5 4h3l1.5 4.5-2 1.3a11 11 0 0 0 6.7 6.7l1.3-2L20 16v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z",
  mail: "M3 6h18v12H3zM3 7l9 6 9-6",
  youtube: "M3 8.5C3 6.6 4.5 5.2 6.4 5.1 8.3 5 10.2 5 12 5s3.7 0 5.6.1c1.9.1 3.4 1.5 3.4 3.4v7c0 1.9-1.5 3.3-3.4 3.4-1.9.1-3.8.1-5.6.1s-3.7 0-5.6-.1C4.5 18.8 3 17.4 3 15.5zM10 9v6l5-3z",
  instagram: "M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm5 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8zm5.5-1.5v.01",
  telegram: "M21 4L3 11l6 2 2 6 3-4 5 4zM9 13l9-7",
  x: "M4 4l16 16M20 4L4 20",
  linkedin: "M4 4h16v16H4zM8 10v6M8 7.5v.01M12 16v-6M12 12.5c0-1.5 1-2.5 2.2-2.5S16 11 16 12.5V16",
};

export default function SiteFooter() {
  const digits = SITE.phone.replace(/\D/g, "");
  const contacts = [
    { icon: ICONS.whatsapp, label: "WhatsApp", href: `https://wa.me/${digits}` },
    { icon: ICONS.phone, label: "Call", href: `tel:+${digits}` },
    ...(SITE.email.startsWith("[") ? [] : [{ icon: ICONS.mail, label: "Email", href: `mailto:${SITE.email}` }]),
    ...(Object.entries(SOCIAL) as [keyof typeof SOCIAL, string][])
      .filter(([, href]) => href)
      .map(([name, href]) => ({ icon: ICONS[name], label: name === "x" ? "X" : name[0].toUpperCase() + name.slice(1), href })),
  ];

  return (
    <footer className="mt-24 border-t border-white/10 bg-black/40">
      <div className="mx-auto grid max-w-[1280px] gap-12 px-6 py-16 md:px-12 lg:grid-cols-[1.6fr_1fr_1fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-5 max-w-sm text-[15px] leading-relaxed text-ink/70">
            Order blocks and liquidity for NSE F&amp;O stocks, on one screen. {SITE.name} scans every F&amp;O stock through the day, ranks the
            strongest buyers and sellers, and draws the demand and supply zones on each chart, so you can read the market in minutes instead of
            opening chart after chart.
          </p>
          <a href={`tel:+${digits}`} className="mt-6 inline-flex items-center gap-3 text-ink hover:text-accent">
            <span className="grid size-10 place-items-center rounded-full bg-accent/15 text-accent">
              <Icon d={ICONS.phone} />
            </span>
            <span>
              <span className="block text-xs text-muted">Call or WhatsApp</span>
              <span className="font-mono text-lg font-semibold">{SITE.phone}</span>
            </span>
          </a>
          <ul className="mt-6 flex flex-wrap gap-2">
            {contacts.map((c) => (
              <li key={c.label}>
                <a
                  href={c.href}
                  target={c.href.startsWith("http") ? "_blank" : undefined}
                  rel="noopener noreferrer"
                  aria-label={c.label}
                  title={c.label}
                  className="grid size-10 place-items-center rounded-full bg-white/[0.06] text-ink/80 transition-colors hover:bg-accent hover:text-[#0e1200]"
                >
                  <Icon d={c.icon} />
                </a>
              </li>
            ))}
          </ul>
        </div>
        {COLUMNS.map(([title, links]) => (
          <nav key={title} aria-label={title}>
            <h2 className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">{title}</h2>
            <ul className="mt-5 space-y-3 text-[15px]">
              {links.map(([label, href]) => (
                <li key={href}>
                  <Link prefetch={false} href={href} className="text-ink/70 transition-colors hover:text-ink">{label}</Link>
                </li>
              ))}
              {title === "Legal" && <li><CookieSettingsLink className="text-ink/70 transition-colors hover:text-ink" /></li>}
            </ul>
          </nav>
        ))}
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-[1280px] flex-wrap items-center justify-between gap-4 px-6 py-6 text-sm text-ink/60 md:px-12">
          <p>© {new Date().getFullYear()} {SITE.name}. Made in India.</p>
          <p className="flex items-center gap-2">
            Payments by
            <span className="rounded-md bg-white/[0.08] px-2 py-0.5 font-semibold text-ink">UPI</span>
          </p>
        </div>
        <p className="mx-auto max-w-[1280px] px-6 pb-8 text-xs leading-relaxed text-ink/50 md:px-12">
          Trading futures and options carries a high risk of loss. {SITE.name} is for analysis only. It never places orders, it is not investment
          advice, and it is not registered with SEBI. Prices can be delayed; check them with your broker before you trade.
        </p>
      </div>
    </footer>
  );
}

function Icon({ d }: { d: string }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}
