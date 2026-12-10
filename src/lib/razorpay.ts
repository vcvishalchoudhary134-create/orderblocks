import { createHmac, timingSafeEqual } from "node:crypto";

// Razorpay one-time payments (Orders + Checkout). Plans never renew by themselves, so no subscriptions.
// PAYMENT_MODE_OVERRIDE picks "test" or "live" keys; anything else means test.
export const paymentMode = () => (process.env.PAYMENT_MODE_OVERRIDE === "live" ? "live" : "test");

const keys = () => {
  const m = paymentMode().toUpperCase();
  return {
    id: process.env[`RZP_KEY_ID_${m}`] ?? "",
    secret: process.env[`RZP_KEY_SECRET_${m}`] ?? "",
    webhook: process.env[`RZP_WEBHOOK_SECRET_${m}`] ?? "",
  };
};

export const razorpayReady = () => !!(keys().id && keys().secret);
export const webhookReady = () => !!keys().webhook;
export const razorpayKeyId = () => keys().id;

async function api<T>(path: string, body?: object): Promise<T> {
  const { id, secret } = keys();
  const response = await fetch(`https://api.razorpay.com/v1${path}`, {
    method: body ? "POST" : "GET",
    headers: { authorization: `Basic ${Buffer.from(`${id}:${secret}`).toString("base64")}`, "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
    cache: "no-store",
  });
  const data = await response.json();
  if (!response.ok) throw new Error(data?.error?.description ?? `Razorpay ${response.status}`);
  return data as T;
}

export type RzpPayment = { id: string; order_id: string; amount: number; currency: string; status: string; method?: string; error_description?: string | null };

// Amount in rupees; Razorpay counts paise.
export const createOrder = (rupees: number, receipt: string, notes: Record<string, string>) =>
  api<{ id: string; amount: number; currency: string }>("/orders", { amount: rupees * 100, currency: "INR", receipt, notes });

export const fetchPayment = (paymentId: string) => api<RzpPayment>(`/payments/${encodeURIComponent(paymentId)}`);

// Accounts without automatic capture leave a payment "authorized": capture it, or it is refunded after a few days.
export const capturePayment = (p: RzpPayment) =>
  api<RzpPayment>(`/payments/${encodeURIComponent(p.id)}/capture`, { amount: p.amount, currency: p.currency });

const same = (a: string, b: string) => {
  const [x, y] = [Buffer.from(a), Buffer.from(b)];
  return x.length === y.length && timingSafeEqual(x, y);
};

// The signature Checkout returns after a payment: proves the payment id belongs to our order.
export const checkoutSignatureOk = (orderId: string, paymentId: string, signature: string) =>
  same(createHmac("sha256", keys().secret).update(`${orderId}|${paymentId}`).digest("hex"), signature);

// The X-Razorpay-Signature header on webhooks, made with the webhook secret.
export const webhookSignatureOk = (body: string, signature: string) =>
  !!keys().webhook && same(createHmac("sha256", keys().webhook).update(body).digest("hex"), signature);
