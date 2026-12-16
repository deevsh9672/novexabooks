import crypto from "crypto";
import { serverEnv } from "../lib/env";
import { timingSafeEqualHex } from "../lib/crypto";
import { brandConfig } from "@/config/brand";

const CASHFREE_API_VERSION = "2023-08-01";
const RETRYABLE_CASHFREE_STATUSES = new Set([429, 500, 502, 503, 504]);

function waitMs(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function formatCashfreeError(status: number, rawBody: string): string {
  const trimmed = (rawBody || "").trim();
  if (trimmed.startsWith("{")) {
    try {
      const parsed = JSON.parse(trimmed) as {
        message?: string;
        error_description?: string;
      };
      const clean = parsed.message || parsed.error_description;
      if (clean) return `Cashfree payment error (${status}): ${clean}`;
    } catch {
      // fall through
    }
  }

  const isHtmlOrGateway =
    trimmed.toLowerCase().includes("<html") ||
    trimmed.toLowerCase().includes("<!doctype") ||
    RETRYABLE_CASHFREE_STATUSES.has(status);

  if (isHtmlOrGateway || status >= 500) {
    return `Cashfree payment gateway is temporarily busy (${status}). Please tap Pay again in a moment.`;
  }

  const stripped = trimmed.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return stripped
    ? `Cashfree order error (${status}): ${stripped.slice(0, 180)}`
    : `Cashfree order error (${status}). Please try again.`;
}

export function isCashfreeConfigured(): boolean {
  const appId = serverEnv.cashfreeAppId;
  const secret = serverEnv.cashfreeSecretKey;
  return Boolean(
    appId &&
      secret &&
      !appId.includes("xxxx") &&
      !secret.includes("xxxx")
  );
}

export function getCashfreeBaseUrl(): string {
  return serverEnv.cashfreeEnv === "production"
    ? "https://api.cashfree.com/pg"
    : "https://sandbox.cashfree.com/pg";
}

/**
 * Verifies Cashfree Webhook Signature (`x-webhook-signature` + `x-webhook-timestamp`).
 * Spec: Base64(HMAC-SHA256(secretKey, timestamp + rawBody))
 */
export function verifyCashfreeWebhookSignature(
  rawBody: string,
  timestamp: string,
  signature: string,
  secretKey = serverEnv.cashfreeWebhookSecret
): boolean {
  if (!rawBody || !timestamp || !signature || !secretKey) return false;
  const signedPayload = `${timestamp}${rawBody}`;
  const expectedBase64 = crypto
    .createHmac("sha256", secretKey)
    .update(signedPayload, "utf8")
    .digest("base64");

  const bufA = Buffer.from(expectedBase64, "utf8");
  const bufB = Buffer.from(signature.trim(), "utf8");
  if (bufA.length !== bufB.length) {
    // Also check hex fallback just in case
    return timingSafeEqualHex(
      crypto
        .createHmac("sha256", secretKey)
        .update(signedPayload, "utf8")
        .digest("hex"),
      signature.trim().toLowerCase()
    );
  }
  return crypto.timingSafeEqual(bufA, bufB);
}

export async function createCashfreeOrder(params: {
  orderNumber: string;
  amountInr: number;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  note?: string;
  siteUrl?: string;
}): Promise<{
  gatewayOrderId: string;
  paymentSessionId: string;
  cfOrderId?: string;
  env: "sandbox" | "production";
  isMock: boolean;
}> {
  if (!isCashfreeConfigured()) {
    if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_FALLBACK !== "true") {
      throw new Error("Cashfree credentials must be configured in production");
    }
    const mockOrderId = params.orderNumber;
    return {
      gatewayOrderId: mockOrderId,
      paymentSessionId: `session_dev_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      env: "sandbox",
      isMock: true,
    };
  }

  const baseSite = (params.siteUrl || brandConfig.siteUrl).replace(/\/+$/, "");
  // Cashfree requires phone digits (10 digits for India)
  const digits = params.customerPhone.replace(/\D/g, "");
  const cleanPhone = digits.length >= 10 ? digits.slice(-10) : "9999999999";

  const requestBody = JSON.stringify({
    order_id: params.orderNumber,
    order_amount: Number(params.amountInr.toFixed(2)),
    order_currency: "INR",
    customer_details: {
      customer_id: `cust_${params.customerId.replace(/[^a-zA-Z0-9_-]/g, "")}`,
      customer_name: params.customerName,
      customer_email: params.customerEmail,
      customer_phone: cleanPhone,
    },
    order_meta: {
      return_url: `${baseSite}/thank-you?orderId={order_id}`,
      notify_url: `${baseSite}/api/webhooks/cashfree`,
    },
    order_note: params.note || "Digital E-Book Edition",
  });

  const maxAttempts = 3;
  let lastError: Error | null = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const response = await fetch(`${getCashfreeBaseUrl()}/orders`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-version": CASHFREE_API_VERSION,
          "x-client-id": serverEnv.cashfreeAppId,
          "x-client-secret": serverEnv.cashfreeSecretKey,
        },
        body: requestBody,
        signal: AbortSignal.timeout(12000),
      });

      if (response.ok) {
        const data = (await response.json()) as {
          cf_order_id?: string | number;
          order_id: string;
          payment_session_id: string;
        };

        return {
          gatewayOrderId: data.order_id,
          paymentSessionId: data.payment_session_id,
          cfOrderId: data.cf_order_id ? String(data.cf_order_id) : undefined,
          env: serverEnv.cashfreeEnv,
          isMock: false,
        };
      }

      const errText = await response.text();
      lastError = new Error(formatCashfreeError(response.status, errText));
      if (
        !RETRYABLE_CASHFREE_STATUSES.has(response.status) ||
        attempt === maxAttempts
      ) {
        throw lastError;
      }
    } catch (err) {
      const message =
        err instanceof Error ? err.message : "Cashfree connection timeout";
      const isTimeoutOrNetwork =
        err instanceof Error &&
        (err.name === "TimeoutError" ||
          err.name === "AbortError" ||
          err.name === "TypeError" ||
          message.includes("temporarily busy"));

      if (!isTimeoutOrNetwork || attempt === maxAttempts) {
        if (err instanceof Error && err.message.startsWith("Cashfree ")) {
          throw err;
        }
        throw new Error(
          "Cashfree payment gateway timed out. Please tap Pay again in a moment."
        );
      }
      lastError = new Error(message);
    }

    await waitMs(attempt * 450);
  }

  throw (
    lastError ||
    new Error("Cashfree payment gateway timed out. Please tap Pay again.")
  );
}

export async function createCashfreeRefund(params: {
  gatewayOrderId: string;
  refundAmountInr: number;
  refundId: string;
  note?: string;
}) {
  if (!isCashfreeConfigured()) return { skipped: true };

  const response = await fetch(
    `${getCashfreeBaseUrl()}/orders/${encodeURIComponent(params.gatewayOrderId)}/refunds`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-api-version": CASHFREE_API_VERSION,
        "x-client-id": serverEnv.cashfreeAppId,
        "x-client-secret": serverEnv.cashfreeSecretKey,
      },
      body: JSON.stringify({
        refund_amount: Number(params.refundAmountInr.toFixed(2)),
        refund_id: params.refundId,
        refund_note: params.note || "Admin refund processed",
      }),
    }
  );

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(formatCashfreeError(response.status, errText));
  }

  return response.json();
}

export interface CashfreeOrderVerification {
  ok: boolean;
  orderStatus?: string;
  orderAmount?: number;
  paymentId?: string;
}

/**
 * Queries Cashfree Orders + Payments API server-to-server using secret keys.
 * Used as a verified fallback when webhooks cannot reach localhost or are delayed.
 */
export async function fetchCashfreeOrderStatus(
  gatewayOrderId: string
): Promise<CashfreeOrderVerification> {
  if (!isCashfreeConfigured() || !gatewayOrderId) {
    return { ok: false };
  }

  try {
    const headers = {
      "x-api-version": CASHFREE_API_VERSION,
      "x-client-id": serverEnv.cashfreeAppId,
      "x-client-secret": serverEnv.cashfreeSecretKey,
    };

    const orderRes = await fetch(
      `${getCashfreeBaseUrl()}/orders/${encodeURIComponent(gatewayOrderId)}`,
      {
        method: "GET",
        headers,
        signal: AbortSignal.timeout(8000),
      }
    );

    if (!orderRes.ok) {
      return { ok: false };
    }

    const orderData = (await orderRes.json()) as {
      order_status?: string;
      order_amount?: number;
    };

    let paymentId: string | undefined;
    if (orderData.order_status === "PAID") {
      try {
        const payRes = await fetch(
          `${getCashfreeBaseUrl()}/orders/${encodeURIComponent(gatewayOrderId)}/payments`,
          {
            method: "GET",
            headers,
            signal: AbortSignal.timeout(8000),
          }
        );
        if (payRes.ok) {
          const payments = (await payRes.json()) as Array<{
            cf_payment_id?: string | number;
            payment_status?: string;
            is_captured?: boolean;
          }>;
          if (Array.isArray(payments)) {
            const successPay =
              payments.find(
                (p) => p.payment_status === "SUCCESS" && p.is_captured
              ) || payments.find((p) => p.payment_status === "SUCCESS");
            if (successPay?.cf_payment_id) {
              paymentId = String(successPay.cf_payment_id);
            }
          }
        }
      } catch {
        // Payment ID fallback handled below
      }
    }

    return {
      ok: true,
      orderStatus: orderData.order_status,
      orderAmount: Number(orderData.order_amount ?? 0),
      paymentId: paymentId || `cf_${gatewayOrderId}`,
    };
  } catch {
    return { ok: false };
  }
}
