import { STOCK_COUNT } from "@/content/site";
import type { Settings } from "./settings";

// What each plan includes, for the billing page and the public pricing section.
export const planFeatures = (s: Settings) => ({
  free: s.paidOnly
    ? ["Top 3 setups on each side", "Trading journal and risk tools", "Guides and checklists"]
    : ["Full scanner while early access lasts", "Trading journal and risk tools", "Guides and checklists"],
  trial: ["Everything in Pro for 7 days", `All ${STOCK_COUNT} F&O stocks`, "Charts, levels and market map", "No renewal: it simply ends"],
  pro: [`All ${STOCK_COUNT} F&O stocks, both sides`, "Order block charts and liquidity levels", "Market map and sectors", "Trading journal and risk tools", "Works on phone and computer"],
  plus: ["Everything in Pro", "Private members' Telegram group", "Live alert when a top stock reaches its zone", "Alerts state facts only: no buy or sell calls"],
});
