import { run } from "@/lib/db";
import { eventsReady, track } from "@/lib/events";
import { activateOrder } from "@/lib/payments";
import { webhookSignatureOk } from "@/lib/razorpay";

// Razorpay calls this when a payment goes through, even if the buyer closed the tab before we heard back.
// Set it in Razorpay: Settings → Webhooks → https://<your site>/api/razorpay/webhook, events payment.captured, order.paid and payment.failed.
export async function POST(request: Request) {
  const body = await request.text();
  if (!webhookSignatureOk(body, request.headers.get("x-razorpay-signature") ?? "")) return new Response("Bad signature", { status: 400 });
  const event = JSON.parse(body) as { event: string; payload?: { payment?: { entity?: { id: string; order_id: string; amount?: number; method?: string; error_description?: string } } } };
  const payment = event.payload?.payment?.entity;
  if ((event.event === "payment.captured" || event.event === "order.paid") && payment?.order_id) {
    try {
      await activateOrder(payment.order_id, payment.id);
    } catch (e) {
      // Orders made by another site on the same Razorpay account are not ours: acknowledge and ignore them.
      if (!(e instanceof Error && e.message === "Unknown order.")) return new Response("Try again", { status: 500 });
    }
  }
  // A failed attempt: noted on the order (it stays open, since the buyer can try again) and in the event log.
  if (event.event === "payment.failed" && payment?.order_id) {
    await eventsReady();
    const row = await run(
      "UPDATE payments SET note = ? WHERE reference = ? AND provider = 'razorpay' AND status = 'created' RETURNING user_id, amount",
      `Failed: ${payment.error_description ?? "no reason given"}`.slice(0, 200), payment.order_id,
    );
    const mine = row.rows[0] as { user_id: number; amount: number } | undefined;
    if (mine) await track("payment_failed", mine.user_id, `${payment.method ?? "?"} · ${payment.error_description ?? "no reason given"}`, mine.amount);
  }
  return new Response("ok");
}
