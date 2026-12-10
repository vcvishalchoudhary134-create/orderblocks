import { SITE } from "@/content/site";
import { all, get, run } from "./db";
import { distance, AT_ZONE, percent, price } from "./format";
import { detail, ensureFresh, marketOpen, scan, type Row } from "./feed";
import { getSettings } from "./settings";

// Posts the scanner's events to Telegram and keeps the paid group to paying members.
//  - Paid group: every live alert (a top-20 stock reaching its zone or sweeping a level), plus the summaries.
//  - Free group: a summary after the open and one after the close, with how many alerts members got.
// The bot token lives in .env (TELEGRAM_BOT_TOKEN). The bot must be an admin of both chats.

const TICK = 60_000;
const DISCLAIMER = `<i>Analysis only, not investment advice. ${SITE.name} is not registered with SEBI.</i>`;

export const telegramReady = () => !!process.env.TELEGRAM_BOT_TOKEN;

export async function telegram<T = unknown>(method: string, body: object): Promise<T> {
  const res = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/${method}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15_000),
  });
  const data = await res.json();
  if (!data.ok) throw new Error(`Telegram ${method}: ${data.description}`);
  return data.result as T;
}

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
export const send = (chat: string, html: string) =>
  telegram("sendMessage", { chat_id: chat, text: html, parse_mode: "HTML", link_preview_options: { is_disabled: true } });

// Each event is sent once, even across restarts.
const firstTime = async (key: string) => (await run("INSERT INTO telegram_sent VALUES (?, ?) ON CONFLICT DO NOTHING", key, Date.now())).changes > 0;

const istNow = () => {
  const ist = new Date(Date.now() + 19800_000);
  return { day: ist.toISOString().slice(0, 10), minutes: ist.getUTCHours() * 60 + ist.getUTCMinutes() };
};

const ranked = (rows: Row[], side: "bull" | "bear") =>
  rows.filter((r) => !r.index && r.side === side).sort((a, b) => b.score - a.score).slice(0, 20);

async function liveAlerts(rows: Row[], day: string) {
  const lines: string[] = [];
  for (const side of ["bull", "bear"] as const)
    for (const [i, r] of ranked(rows, side).entries()) {
      const head = `${side === "bull" ? "▲" : "▼"} <b>${escape(r.symbol)}</b>`;
      const tail = `Rank ${i + 1} ${side === "bull" ? "bullish" : "bearish"}, ${percent(r.fromOpen)} today, strength ${r.score}`;
      const zone = side === "bull" ? r.demand : r.supply;
      if (zone && distance(r.price, zone) <= AT_ZONE && (await firstTime(`${day}:${r.symbol}:zone:${zone.side}:${zone.t}`)))
        lines.push(`${head} reached its ${zone.side} zone ${price(zone.bottom)} – ${price(zone.top)}\n${tail}`);
      const sweep = detail(r.symbol, 5)?.analysis.sweeps.at(-1);
      if (sweep && Date.now() / 1000 - sweep.t < 1800 && (await firstTime(`${r.symbol}:sweep:${sweep.t}`)))
        lines.push(`${head} swept the liquidity ${sweep.side === "high" ? "above" : "below"} ${price(sweep.p)} and closed back\n${tail}`);
    }
  return lines;
}

function summary(rows: Row[], title: string) {
  const list = (side: "bull" | "bear") =>
    ranked(rows, side).slice(0, 3).map((r, i) => `${i + 1}. <b>${escape(r.symbol)}</b> ${percent(r.fromOpen)}, strength ${r.score}`).join("\n") || "None clear yet";
  const stocks = rows.filter((r) => !r.index);
  const up = stocks.filter((r) => r.fromOpen > 0).length;
  return `<b>${title}</b>\n${up} stocks up, ${stocks.length - up} down\n\n<b>Strongest buyers</b>\n${list("bull")}\n\n<b>Strongest sellers</b>\n${list("bear")}`;
}

const alertsToday = async (day: string) =>
  (await get<{ n: number }>(
    "SELECT COUNT(*) n FROM telegram_sent WHERE at > ? AND (key LIKE '%:zone:%' OR key LIKE '%:sweep:%')", Date.parse(`${day}T00:00:00+05:30`),
  ))!.n;

async function post() {
  const { tgFree, tgPaid } = await getSettings();
  if (!tgFree && !tgPaid) return;
  await ensureFresh();
  const now = Date.now();
  const data = scan(true);
  if (data.loading || !data.rows.length || !data.lastCandle) return;
  const { day, minutes } = istNow();
  const fresh = new Date((data.lastCandle + 19800) * 1000).toISOString().slice(0, 10) === day;
  const site = process.env.SITE_URL ?? "";

  if (tgPaid && marketOpen(now) && fresh) {
    const lines = await liveAlerts(data.rows, day);
    for (let i = 0; i < lines.length; i += 10) await send(tgPaid, `${lines.slice(i, i + 10).join("\n\n")}\n\n${DISCLAIMER}`);
  }
  if (fresh && minutes >= 9 * 60 + 45 && (await firstTime(`${day}:open`))) {
    const text = summary(data.rows, "After the first 30 minutes");
    if (tgPaid) await send(tgPaid, `${text}\n\n${DISCLAIMER}`);
    if (tgFree) await send(tgFree, `${text}\n\nMembers get a live alert the moment a top stock reaches its zone.${site ? ` Join: ${site}/checkout` : ""}\n\n${DISCLAIMER}`);
  }
  if (fresh && minutes >= 15 * 60 + 35 && (await firstTime(`${day}:close`))) {
    const text = summary(data.rows, "Day close");
    const count = await alertsToday(day);
    if (tgPaid) await send(tgPaid, `${text}\n\n${DISCLAIMER}`);
    if (tgFree)
      await send(tgFree, `${text}\n\nMembers got ${count} live zone alerts today.${site ? ` Get them tomorrow: ${site}/checkout` : ""}\n\n${DISCLAIMER}`);
  }
}

type Update = {
  update_id: number;
  my_chat_member?: { chat: { id: number; title?: string; type: string }; new_chat_member: { status: string } };
  chat_member?: {
    chat: { id: number };
    new_chat_member: { status: string; user: { id: number } };
    invite_link?: { name?: string };
  };
};

// Chats the bot has been added to, so the admin can pick the free and the paid one.
export const seenChats = async () =>
  JSON.parse((await get<{ value: string }>("SELECT value FROM settings WHERE key = 'tgChats'"))?.value ?? "[]") as { id: string; title: string }[];

async function readUpdates() {
  const offset = Number((await get<{ value: string }>("SELECT value FROM settings WHERE key = 'tgOffset'"))?.value ?? 0);
  const updates = await telegram<Update[]>("getUpdates", { offset, timeout: 0, allowed_updates: ["my_chat_member", "chat_member"] });
  const save = (key: string, value: string) =>
    run("INSERT INTO settings VALUES (?, ?) ON CONFLICT (key) DO UPDATE SET value = excluded.value", key, value);
  const { tgPaid } = await getSettings();
  for (const u of updates) {
    if (u.my_chat_member) {
      const { chat, new_chat_member } = u.my_chat_member;
      const others = (await seenChats()).filter((c) => c.id !== String(chat.id));
      const present = ["administrator", "member"].includes(new_chat_member.status);
      await save("tgChats", JSON.stringify(present ? [...others, { id: String(chat.id), title: chat.title ?? chat.type }] : others));
    }
    // Someone joined the paid chat with their personal invite link: remember who they are on Telegram.
    const m = u.chat_member;
    const owner = m?.invite_link?.name?.match(/^u(\d+)$/);
    if (m && owner && String(m.chat.id) === tgPaid && m.new_chat_member.status === "member")
      await run("UPDATE users SET telegram_id = ? WHERE id = ?", m.new_chat_member.user.id, Number(owner[1]));
    await save("tgOffset", String(u.update_id + 1));
  }
}

// Members whose plan has ended are removed (banned and unbanned at once, so a new link lets them back in).
async function removeExpired() {
  const { tgPaid } = await getSettings();
  if (!tgPaid) return;
  const gone = await all<{ id: number; telegram_id: number }>(
    "SELECT id, telegram_id FROM users WHERE telegram_id IS NOT NULL AND role != 'admin' AND (plus_until < ? OR blocked = 1)", Date.now(),
  );
  for (const u of gone) {
    await telegram("banChatMember", { chat_id: tgPaid, user_id: u.telegram_id });
    await telegram("unbanChatMember", { chat_id: tgPaid, user_id: u.telegram_id, only_if_banned: true });
    await run("UPDATE users SET telegram_id = NULL WHERE id = ?", u.id);
  }
}

// A one-person link to the paid chat, valid for an hour. Its name ties the member back to the account.
export async function inviteLink(userId: number) {
  const { tgPaid } = await getSettings();
  const link = await telegram<{ invite_link: string }>("createChatInviteLink", {
    chat_id: tgPaid, name: `u${userId}`, member_limit: 1, expire_date: Math.floor(Date.now() / 1000) + 3600,
  });
  return link.invite_link;
}

const store = globalThis as unknown as { telegramLoop?: ReturnType<typeof setInterval> };

export function startTelegram() {
  if (!telegramReady() || store.telegramLoop) return;
  let busy = false;
  const tick = async () => {
    if (busy) return;
    busy = true;
    for (const job of [readUpdates, removeExpired, post])
      await job().catch((e) => console.error("[telegram]", e instanceof Error ? e.message : e));
    busy = false;
  };
  store.telegramLoop = setInterval(tick, TICK);
  void tick();
}
