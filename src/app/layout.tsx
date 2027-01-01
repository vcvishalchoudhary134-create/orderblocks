import type { Metadata } from "next";
import { Geist_Mono, Inter } from "next/font/google";
import CookieConsent from "@/components/CookieConsent";
import ErrorReporter from "@/components/ErrorReporter";
import { siteUrl } from "@/content/site";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  openGraph: { siteName: "OrderBlocks", type: "website" },
  // Google Search Console's HTML-tag check (GOOGLE_SITE_VERIFICATION in .env).
  verification: process.env.GOOGLE_SITE_VERIFICATION ? { google: process.env.GOOGLE_SITE_VERIFICATION } : undefined,
  // Google Trends, India: "order block" is the rising trading search (about as big as "intraday stocks");
  // "scanner" and "indicator" add little, and "supply demand zone" is the next related term.
  title: "OrderBlocks: Order Block Stocks Today for NSE F&O",
  description:
    "Order block scanner and screener for NSE F&O stocks, updated through the day: supply and demand zones, liquidity sweeps and the strongest intraday movers. Start for 30 days.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // Browser extensions add attributes to <html> before React loads; this only silences that tag.
    <html lang="en-IN" data-scroll-behavior="smooth" suppressHydrationWarning className={`${inter.variable} ${geistMono.variable} antialiased`}>
      <body>{children}<ErrorReporter /><CookieConsent /></body>
    </html>
  );
}
