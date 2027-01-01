import { STOCK_COUNT } from "@/content/site";
import { STARTER } from "./starter";

// What each plan includes, for the billing page and the public pricing section.
export const planFeatures = () => ({
  trial: [
    "Today's top 3 setups on each side, with Nifty and Bank Nifty",
    `${STARTER.picksPerDay} more stocks of your choice a day`,
    "Order block charts and liquidity levels",
    `Watchlist of up to ${STARTER.watchlist} stocks`,
  ],
  // Shown with a lock on the Starter card: what Pro adds.
  trialLocked: [`All ${STOCK_COUNT} F&O stocks`, "Full market map and sectors", "Trading journal and risk tools"],
  pro: [`All ${STOCK_COUNT} F&O stocks, both sides`, "Order block charts and liquidity levels", "Market map and sectors", "Trading journal and risk tools", "Works on phone and computer"],
  plus: ["Everything in Pro", "Alerts page for the stocks you pick, with desktop alerts", "Alert history and daily success rate", "Private members' Telegram group", "Alerts state facts only: no buy or sell calls"],
});
