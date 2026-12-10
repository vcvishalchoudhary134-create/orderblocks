import { cache } from "react";
import { all } from "./db";

export type Settings = {
  upi: string;
  monthly: number;
  yearly: number;
  trial: number;
  plus: number;
  plusYearly: number;
  paidOnly: boolean;
  bannerText: string;
  bannerLink: string;
  // Telegram chat ids, chosen in the admin dashboard from the chats the bot has been added to.
  tgFree: string;
  tgPaid: string;
};

// Managed from the admin dashboard. Checkout stays closed until a UPI ID is saved.
export const getSettings = cache(async (): Promise<Settings> => {
  const rows = await all<{ key: string; value: string }>("SELECT key, value FROM settings");
  const saved = Object.fromEntries(rows.map((r) => [r.key, r.value]));
  return {
    upi: saved.upi ?? "",
    monthly: Number(saved.monthly ?? 499),
    yearly: Number(saved.yearly ?? 6999),
    trial: Number(saved.trial ?? 99),
    plus: Number(saved.plus ?? 999),
    plusYearly: Number(saved.plusYearly ?? 9999),
    paidOnly: saved.paidOnly === "1",
    bannerText: saved.bannerText ?? "",
    bannerLink: saved.bannerLink ?? "",
    tgFree: saved.tgFree ?? "",
    tgPaid: saved.tgPaid ?? "",
  };
});

// tier "plus" also opens the members' Telegram group. "trial" (Starter) can be bought once per account.
export type Plan = { id: string; name: string; tier: "pro" | "plus"; amount: number; days: number };
export const allPlans = (s: Settings): Plan[] => [
  { id: "trial", name: "Starter", tier: "pro", amount: s.trial, days: 7 },
  { id: "monthly", name: "Monthly", tier: "pro", amount: s.monthly, days: 30 },
  { id: "yearly", name: "Yearly", tier: "pro", amount: s.yearly, days: 365 },
  { id: "plus", name: "Pro + Telegram monthly", tier: "plus", amount: s.plus, days: 30 },
  { id: "plus-yearly", name: "Pro + Telegram yearly", tier: "plus", amount: s.plusYearly, days: 365 },
];
// The two plain Pro plans, as shown on the home page.
export const plansFrom = (s: Settings) => allPlans(s).filter((p) => p.id === "monthly" || p.id === "yearly");

// Yearly price compared with paying monthly for a year.
export const yearlySaving = (s: Settings) => Math.round((1 - s.yearly / ((s.monthly * 365) / 30)) * 100);

// The admin's message, or one that is true for the current settings. "off" hides the banner.
export function banner(s: Settings) {
  if (s.bannerText === "off") return null;
  if (s.bannerText) return { text: s.bannerText, link: s.bannerLink || "/register" };
  if (!s.paidOnly) return { text: "Launch preview: every feature is free while we are new.", link: "/register" };
  const saving = yearlySaving(s);
  return saving > 0 ? { text: `Save ${saving}% with the yearly plan.`, link: "/pricing" } : null;
}

export const rupees = (n: number) => `₹${n.toLocaleString("en-IN")}`;
