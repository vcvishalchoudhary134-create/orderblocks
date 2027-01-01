import { SITE, type Section } from "./site";

type Doc = { title: string; intro: string; sections: Section[] };
const { name, business, city, email, grievanceOfficer, refundDays } = SITE;

// The same line on every standard page: another company has a similar name.
const INDEPENDENT: Section = ["Independent service", `${name} (orderblocks.in) is an independent service. It is not connected with, owned by or endorsed by order-block.com.`];

// Drafts: have a lawyer check these before taking payments.

export const DISCLAIMER: Doc = {
  title: "Disclaimer",
  intro: `${name} is an analysis tool. It does not tell you what to buy or sell.`,
  sections: [
    ["Not investment advice", "Rankings, zones and levels are calculated by fixed rules from past prices. They are not recommendations, and they do not consider your finances or goals.", "Speak to a SEBI-registered adviser before making an investment decision."],
    ["Registration", `${business} is not registered with SEBI as an investment adviser, research analyst, portfolio manager or stock broker.`],
    ["Trading risk", "Futures and options can lose money quickly, and losses can be larger than the amount you put in. A SEBI study published in January 2023 found that 9 out of 10 individual traders in the equity F&O segment made net losses."],
    ["Prices and accuracy", "Prices can be late, missing or wrong. Check the price with your broker before you act on anything you see here."],
    ["Past movement", "A zone that held before can fail the next time. A strong ranking describes what has already happened today, not what happens next."],
    ["Your responsibility", "You decide your own trades and you carry the result. We do not place orders or connect to your trading account."],
    INDEPENDENT,
  ],
};

export const DISCLOSURES: Doc = {
  title: "Disclosures",
  intro: "How the numbers are made, where prices come from, and what we do not do.",
  sections: [
    ["How stocks are ranked", "Strength is today's move from the open divided by the stock's normal daily range, then reduced by the share of the move it has given back. 100 means a full normal day's range in one direction. Choppy stocks score zero.", "The same rule applies to every stock. Nobody can pay to be ranked."],
    ["How zones are found", "A demand zone is the last falling candle before a strong rise that closes above an earlier swing high. A supply zone is the reverse. When a candle closes through the far side, the zone is removed.", "These are patterns in price candles. They are not a record of real institutional orders."],
    ["Where prices come from", "Prices currently come from an unofficial public source and can be delayed."],
    ["Trademarks", `NSE, NIFTY and company names belong to their owners. ${name} is not affiliated with or endorsed by any exchange, broker or listed company.`],
    ["Conflicts of interest", `People who work on ${name} may hold or trade the stocks shown. This does not change any ranking.`],
    ["Reviews", "Reviews are written by account holders. We choose which ones to publish and do not change their words."],
    ["Contact", `Questions about these disclosures: ${email}.`],
    INDEPENDENT,
  ],
};

export const PRIVACY: Doc = {
  title: "Privacy policy",
  intro: `What ${name} stores about you, and why.`,
  sections: [
    ["Who we are", `${name} is run by ${business}, ${city}.`],
    ["What we store", "Your name, email address and an encoded form of your password that we cannot read. If you buy a plan, we also store the amount and your UPI reference number. If you write a review, we store its text.", "Our server may keep standard technical logs, such as your IP address and the pages requested."],
    ["Why we store it", "To sign you in, check payments, start your plan and keep the site working."],
    ["Your trading journal", "Journal entries, checklists and toolkit data are saved in your browser and copied to your account, so they sync across your devices. Only you can see them. Ask us and we will delete them."],
    ["Cookies", "Cookies that keep you signed in and remember your cookie choice are always on. Analytics and advertising cookies are optional and set only if you allow them; we do not use any yet. See the cookie policy."],
    ["Sharing", "We do not sell personal data. Our hosting and database provider (Supabase) stores it for us so the site can run, and sends the sign-up and password emails."],
    ["Your rights", "You can ask what we hold about you, and ask us to correct or delete it. We may have to keep payment records for tax law."],
    ["Grievance officer", `${grievanceOfficer}, ${email}.`],
    INDEPENDENT,
  ],
};

export const TERMS: Doc = {
  title: "Terms and conditions",
  intro: `These terms apply when you use ${name}, run by ${business}, ${city}.`,
  sections: [
    ["Who can use it", "You must be 18 or older and able to enter a contract under Indian law. Each account is for one person."],
    ["What you get", `You may use ${name} for your own analysis. You may not resell it, copy its data in bulk, share paid access, or try to break or overload it.`],
    ["No advice and no orders", `${name} gives analysis only. It does not give investment advice, manage money or place trades. The disclaimer is part of these terms.`],
    ["Plans and payment", "The price and duration are shown before you pay. A plan starts once we have checked your payment, and it does not renew automatically."],
    ["Availability", "We depend on data sources, networks and hosting that we do not control. The service can be late, wrong or unavailable, including during market hours."],
    ["Our content", `The ${name} name, text and design belong to ${business}. Open-source parts remain under their own licences.`],
    ["Ending access", "You can stop using the service at any time. We can block accounts that break these terms."],
    ["Liability", "As far as the law allows, we are not responsible for trading losses. Our total liability is limited to what you paid us in the 3 months before the claim."],
    ["Changes", "We may update these terms. The date at the top shows the latest version."],
    ["Law and disputes", `Indian law applies, and the courts of ${city} have jurisdiction.`],
    ["Contact", `${grievanceOfficer}, ${email}.`],
    INDEPENDENT,
  ],
};

export const REFUNDS: Doc = {
  title: "Refund policy",
  intro: `Refunds are available on the Pro + Telegram plan only, within ${refundDays} days of your first purchase.`,
  sections: [
    ["Pro + Telegram", `If your first purchase is the Pro + Telegram plan and ${name} is not useful to you, ask for a full refund within ${refundDays} days of paying. You do not have to give a reason.`],
    ["Starter and Pro", "Payments for the Starter and Pro plans are not refunded."],
    ["Charged twice, or a fault on our side", "On any plan, we refund you if you were charged twice or could not use the service because of a fault on our side."],
    ["Payments before this change", `This policy applies to payments made after it was published on ${SITE.refundPolicyUpdated}. Earlier payments keep the earlier policy: a full refund of a first purchase on any plan, asked for within ${refundDays} days.`],
    ["How to ask", `Write to ${email} from your account's email address. Approved refunds go back to the UPI account you paid from.`],
  ],
};
