import type { NextRequest } from "next/server";
import { outcome, payments, rangeStart, readDays } from "@/lib/admin-data";
import { requireAdmin } from "@/lib/auth";

// The payments list as a spreadsheet, with the same filters as the revenue page.
// Capped so one download cannot pull the whole table into memory; narrow the dates for more.
const MAX_ROWS = 5000;
export async function GET(request: NextRequest) {
  await requireAdmin();
  const s = request.nextUrl.searchParams;
  const { rows, total } = await payments({ since: rangeStart(readDays(s.get("days") ?? undefined)), status: s.get("status") || "all", q: s.get("q") ?? "", mode: s.get("mode") || "live", per: MAX_ROWS, max: MAX_ROWS });
  const cell = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [
    ["Date (IST)", "Name", "Email", "Plan", "Days", "Amount (INR)", "Provider", "Mode", "Order or UPI reference", "Payment id", "Result", "Note"],
    ...rows.map((p) => [
      new Date(p.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }), p.name, p.email, p.plan, p.days, p.amount,
      p.provider, p.mode, p.reference, p.payment_id, outcome(p), p.note,
    ]),
    ...(total > rows.length ? [[`Only the newest ${rows.length} of ${total} rows. Pick a shorter date range for the rest.`]] : []),
  ].map((r) => r.map(cell).join(","));
  return new Response(`\uFEFF${lines.join("\r\n")}`, {
    headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="payments-${new Date().toISOString().slice(0, 10)}.csv"` },
  });
}
