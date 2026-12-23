import { confirmRazorpay, startRazorpay, type Message } from "@/app/actions";

type RzpResponse = { razorpay_order_id: string; razorpay_payment_id: string; razorpay_signature: string };
type RzpInstance = { open: () => void; on: (event: "payment.failed", f: (e: { error?: { description?: string } }) => void) => void };
declare global {
  interface Window { Razorpay?: new (options: object) => RzpInstance }
}

// Razorpay Checkout's script, loaded the first time someone clicks Pay.
const loadCheckout = () =>
  new Promise<boolean>((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

// Opens Razorpay Checkout over the current page. Used by the billing page and the last welcome step.
// say: what to show the person. idle: the window closed or could not open, so Pay can be pressed again.
// paid: the payment is confirmed and the plan is active.
export async function payWithRazorpay(planId: string, { say, idle, paid }: { say: (m: Message) => void; idle: () => void; paid: () => void }) {
  const stop = (text: string) => {
    say({ ok: false, text });
    idle();
  };
  say(null);
  const order = await startRazorpay(planId);
  if (!("order" in order) || !order.order) return stop(order.error ?? "Could not start the payment.");
  if (!(await loadCheckout()) || !window.Razorpay) return stop("Razorpay did not load. Check your connection and try again.");
  const rzp = new window.Razorpay({
    key: order.key, order_id: order.order, amount: order.amount, currency: "INR",
    name: "OrderBlocks", description: order.description, prefill: { name: order.name, email: order.email }, theme: { color: "#c8f135" },
    handler: async (r: RzpResponse) => {
      say({ ok: true, text: "Confirming your payment…" });
      const message = await confirmRazorpay(r.razorpay_order_id, r.razorpay_payment_id, r.razorpay_signature)
        .catch((): Message => ({ ok: false, text: "We could not confirm this payment yet. If money left your account, your plan will start within a few minutes." }));
      say(message);
      idle();
      if (message?.ok) paid();
    },
    modal: { ondismiss: idle },
  });
  rzp.on("payment.failed", (e) => say({ ok: false, text: e.error?.description ?? "The payment failed. No money was taken." }));
  rzp.open();
}
