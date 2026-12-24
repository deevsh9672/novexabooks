import Razorpay from "razorpay";
import { verifyRazorpayPaymentSignature } from "../lib/crypto";
import { serverEnv } from "../lib/env";

let client: Razorpay | null = null;
let lastKeyFingerprint = "";

export function isRazorpayConfigured(): boolean {
  const id = serverEnv.razorpayKeyId;
  const secret = serverEnv.razorpayKeySecret;
  return Boolean(
    id &&
      secret &&
      !id.includes("xxxxxx") &&
      !secret.includes("xxxxxx")
  );
}

export function getRazorpayClient(): Razorpay {
  if (!isRazorpayConfigured()) {
    throw new Error("RAZORPAY_NOT_CONFIGURED");
  }
  const fp = `${serverEnv.razorpayKeyId}:${serverEnv.razorpayKeySecret}`;
  if (!client || lastKeyFingerprint !== fp) {
    client = new Razorpay({
      key_id: serverEnv.razorpayKeyId,
      key_secret: serverEnv.razorpayKeySecret,
    });
    lastKeyFingerprint = fp;
  }
  return client;
}

export async function createRazorpayOrder(params: {
  amountInr: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<{ id: string; amountPaise: number; currency: string; isMock: boolean }> {
  const amountPaise = Math.round(params.amountInr * 100);

  if (!isRazorpayConfigured()) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Razorpay keys must be configured in production");
    }
    return {
      id: `order_dev_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      amountPaise,
      currency: "INR",
      isMock: true,
    };
  }

  const rp = getRazorpayClient();
  let created: { id: string; amount: string | number; currency: string };
  try {
    created = await rp.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt: params.receipt,
      notes: params.notes,
    });
  } catch (err) {
    if (err instanceof Error) throw err;
    const rzpErr = err as {
      statusCode?: number;
      error?: { description?: string; code?: string };
      message?: string;
    };
    const desc =
      rzpErr?.error?.description ||
      rzpErr?.message ||
      "Unable to create Razorpay order";
    const status = rzpErr?.statusCode ? ` (${rzpErr.statusCode})` : "";
    if (rzpErr?.statusCode === 401) {
      throw new Error(
        `Razorpay Authentication failed (401): please check RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET`
      );
    }
    throw new Error(`Razorpay error${status}: ${desc}`);
  }

  return {
    id: created.id,
    amountPaise: Number(created.amount),
    currency: created.currency,
    isMock: false,
  };
}

/**
 * Verifies Razorpay Checkout response signature AND confirms payment state
 * directly against Razorpay's server API (capturing authorized payments if needed).
 */
export async function verifyRazorpayOrderPayment(params: {
  orderId: string;
  paymentId: string;
  signature: string;
  expectedAmountInr: number;
}): Promise<{ verified: boolean; reason?: string; status?: string }> {
  if (
    !verifyRazorpayPaymentSignature(
      params.orderId,
      params.paymentId,
      params.signature
    )
  ) {
    return { verified: false, reason: "INVALID_PAYMENT_SIGNATURE" };
  }

  if (!isRazorpayConfigured()) {
    return { verified: false, reason: "RAZORPAY_NOT_CONFIGURED" };
  }

  try {
    const rp = getRazorpayClient();
    const payment = await rp.payments.fetch(params.paymentId);
    if (payment.order_id && payment.order_id !== params.orderId) {
      return { verified: false, reason: "ORDER_ID_MISMATCH" };
    }

    const expectedPaise = Math.round(params.expectedAmountInr * 100);
    if (Number(payment.amount) < expectedPaise - 1) {
      return { verified: false, reason: "AMOUNT_MISMATCH" };
    }

    if (payment.status === "captured") {
      return { verified: true, status: "captured" };
    }

    if (payment.status === "authorized") {
      const captured = await rp.payments.capture(
        params.paymentId,
        Number(payment.amount),
        payment.currency || "INR"
      );
      if (captured.status === "captured") {
        return { verified: true, status: "captured" };
      }
      return { verified: true, status: "authorized" };
    }

    return {
      verified: false,
      reason: `UNPAID_STATUS_${String(payment.status || "unknown").toUpperCase()}`,
    };
  } catch (err) {
    return {
      verified: false,
      reason: err instanceof Error ? err.message : "RAZORPAY_VERIFY_FAILED",
    };
  }
}

/**
 * Fetches payments for a Razorpay order directly from Razorpay's API to
 * reconcile pending orders on the thank-you status check.
 */
export async function checkRazorpayOrderStatus(
  orderId: string,
  expectedAmountInr: number
): Promise<{
  ok: boolean;
  status: "pending" | "paid" | "failed";
  paymentId?: string;
}> {
  if (!isRazorpayConfigured() || !orderId) {
    return { ok: false, status: "pending" };
  }
  try {
    const rp = getRazorpayClient();
    const expectedPaise = Math.round(expectedAmountInr * 100);
    const list = await rp.orders.fetchPayments(orderId);
    const items = (list as { items?: Array<{ id: string; status: string; amount: number | string; currency?: string }> }).items || [];

    const captured = items.find(
      (p) => p.status === "captured" && Number(p.amount) >= expectedPaise - 1
    );
    if (captured) {
      return { ok: true, status: "paid", paymentId: captured.id };
    }

    const authorized = items.find(
      (p) => p.status === "authorized" && Number(p.amount) >= expectedPaise - 1
    );
    if (authorized) {
      await rp.payments
        .capture(authorized.id, Number(authorized.amount), authorized.currency || "INR")
        .catch(() => {});
      return { ok: true, status: "paid", paymentId: authorized.id };
    }

    const orderObj = await rp.orders.fetch(orderId);
    if (orderObj.status === "paid") {
      return {
        ok: true,
        status: "paid",
        paymentId: items[0]?.id || `rzp_${orderId}`,
      };
    }

    return { ok: true, status: "pending" };
  } catch {
    return { ok: false, status: "pending" };
  }
}
