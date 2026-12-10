import { activateOrder } from "@/lib/payments";
import { webhookSignatureOk } from "@/lib/razorpay";

// Razorpay calls this when a payment goes through, even if the buyer closed the tab before we heard back.
// Set it in Razorpay: Settings → Webhooks → https://<your site>/api/razorpay/webhook, events payment.captured and order.paid.
export async function POST(request: Request) {
  const body = await request.text();
  if (!webhookSignatureOk(body, request.headers.get("x-razorpay-signature") ?? "")) return new Response("Bad signature", { status: 400 });
  const event = JSON.parse(body) as { event: string; payload?: { payment?: { entity?: { id: string; order_id: string } } } };
  const payment = event.payload?.payment?.entity;
  if ((event.event === "payment.captured" || event.event === "order.paid") && payment?.order_id) {
    try {
      await activateOrder(payment.order_id, payment.id);
    } catch (e) {
      // Orders made by another site on the same Razorpay account are not ours: acknowledge and ignore them.
      if (!(e instanceof Error && e.message === "Unknown order.")) return new Response("Try again", { status: 500 });
    }
  }
  return new Response("ok");
}
