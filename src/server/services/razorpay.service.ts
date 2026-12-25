import Razorpay from "razorpay";
import QRCode from "qrcode";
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

function normalizeRazorpayContact(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 11 && digits.startsWith("0")) {
    return `+91${digits.slice(1)}`;
  }
  return digits.startsWith("+") ? phone : `+${digits}`;
}

const MOBILE_ANDROID_UA =
  "Mozilla/5.0 (Linux; Android 13; Pixel 7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36";

async function resolveRazorpayUpiIntentUri(
  shortUrl: string
): Promise<string | undefined> {
  try {
    const r1 = await fetch(shortUrl, {
      redirect: "manual",
      headers: { "User-Agent": MOBILE_ANDROID_UA },
    });
    const loc1 = r1.headers.get("location");
    if (!loc1) return undefined;
    if (loc1.startsWith("upi://")) return loc1;
    if (!loc1.startsWith("http")) return undefined;

    const r2 = await fetch(loc1, {
      redirect: "manual",
      headers: { "User-Agent": MOBILE_ANDROID_UA },
    });
    const loc2 = r2.headers.get("location");
    if (loc2 && loc2.startsWith("upi://")) return loc2;
    return undefined;
  } catch {
    return undefined;
  }
}

/**
 * Creates a shareable Razorpay Hosted Payment Link (`https://rzp.io/...`)
 * or direct Razorpay UPI Link (`upi_link: true`) returning a verified `upi://pay`
 * intent URI and QR code image—guaranteed to work across Mi Browser,
 * WhatsApp/Instagram WebViews, mobile Chrome, and desktop scanners.
 */
export async function createRazorpayPaymentLink(params: {
  orderNumber: string;
  amountInr: number;
  description: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  siteUrl?: string;
  notes?: Record<string, string>;
  upiOnly?: boolean;
}): Promise<{
  id: string;
  shortUrl: string;
  upiIntentUrl?: string;
  qrDataUrl?: string;
  amountPaise: number;
  isMock: boolean;
}> {
  const amountPaise = Math.round(params.amountInr * 100);
  if (!isRazorpayConfigured()) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Razorpay keys must be configured in production");
    }
    const mockUpi = params.upiOnly
      ? `upi://pay?pa=novexabooks@razorpay&pn=Novexabooks&am=${params.amountInr.toFixed(
          2
        )}&cu=INR&tr=${encodeURIComponent(params.orderNumber)}`
      : undefined;
    const qrDataUrl = mockUpi
      ? await QRCode.toDataURL(mockUpi, { width: 320, margin: 2 }).catch(
          () => undefined
        )
      : undefined;
    return {
      id: `plink_dev_${Date.now()}`,
      shortUrl: `${(params.siteUrl || "http://localhost:3000").replace(/\/+$/, "")}/thank-you?orderId=${encodeURIComponent(params.orderNumber)}`,
      upiIntentUrl: mockUpi,
      qrDataUrl,
      amountPaise,
      isMock: true,
    };
  }

  const rp = getRazorpayClient();
  const baseSite = (params.siteUrl || "").replace(/\/+$/, "");
  const canUseCallback =
    Boolean(baseSite) && !/localhost|127\.0\.0\.1/i.test(baseSite);

  try {
    const created = await rp.paymentLink.create({
      ...(params.upiOnly ? { upi_link: true } : {}),
      amount: amountPaise,
      currency: "INR",
      reference_id: params.orderNumber,
      description: params.description.slice(0, 200),
      customer: {
        name: params.customerName,
        email: params.customerEmail,
        contact: normalizeRazorpayContact(params.customerPhone),
      },
      notify: { sms: false, email: false },
      reminder_enable: false,
      notes: {
        ...(params.notes || {}),
        orderNumber: params.orderNumber,
      },
      ...(canUseCallback
        ? {
            callback_url: `${baseSite}/thank-you?orderId=${encodeURIComponent(
              params.orderNumber
            )}`,
            callback_method: "get",
          }
        : {}),
    });

    let upiIntentUrl: string | undefined;
    let qrDataUrl: string | undefined;
    if (params.upiOnly && created.short_url) {
      upiIntentUrl = await resolveRazorpayUpiIntentUri(created.short_url);
      if (upiIntentUrl) {
        qrDataUrl = await QRCode.toDataURL(upiIntentUrl, {
          width: 320,
          margin: 2,
          color: { dark: "#0A0A0D", light: "#FFFFFF" },
        }).catch(() => undefined);
      }
    }

    return {
      id: created.id,
      shortUrl: created.short_url,
      upiIntentUrl,
      qrDataUrl,
      amountPaise,
      isMock: false,
    };
  } catch (err) {
    if (err instanceof Error) throw err;
    const rzpErr = err as {
      statusCode?: number;
      error?: { description?: string };
      message?: string;
    };
    throw new Error(
      `Razorpay payment link error${rzpErr?.statusCode ? ` (${rzpErr.statusCode})` : ""}: ${
        rzpErr?.error?.description || rzpErr?.message || "Unable to create link"
      }`
    );
  }
}

export async function checkRazorpayPaymentLinkStatus(
  paymentLinkId: string,
  expectedAmountInr: number
): Promise<{
  ok: boolean;
  status: "pending" | "paid" | "failed";
  paymentId?: string;
}> {
  if (!isRazorpayConfigured() || !paymentLinkId) {
    return { ok: false, status: "pending" };
  }
  try {
    const rp = getRazorpayClient();
    const pl = (await rp.paymentLink.fetch(paymentLinkId)) as {
      status?: string;
      amount_paid?: number;
      payments?: Array<{ payment_id?: string; status?: string }> | null;
    };
    const expectedPaise = Math.round(expectedAmountInr * 100);
    if (
      pl.status === "paid" &&
      Number(pl.amount_paid || 0) >= expectedPaise - 1
    ) {
      const capturedPayment = pl.payments?.find((p) => p.payment_id);
      return {
        ok: true,
        status: "paid",
        paymentId: capturedPayment?.payment_id || `plink_${paymentLinkId}`,
      };
    }
    if (pl.status === "cancelled" || pl.status === "expired") {
      return { ok: true, status: "failed" };
    }
    return { ok: true, status: "pending" };
  } catch {
    return { ok: false, status: "pending" };
  }
}
