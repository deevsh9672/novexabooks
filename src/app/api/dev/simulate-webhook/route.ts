import crypto from "crypto";
import { NextResponse } from "next/server";
import { serverEnv } from "@/server/lib/env";
import { isDemoFallbackEnabled } from "@/server/lib/demo-store";
import { isCashfreeConfigured } from "@/server/services/cashfree.service";
import { isRazorpayConfigured } from "@/server/services/razorpay.service";
import { processCashfreeWebhook } from "@/server/services/order.service";

/**
 * Local development / demo helper ONLY: signs a Cashfree `PAYMENT_SUCCESS_WEBHOOK`
 * payload (`Base64(HMAC-SHA256(secret, timestamp + rawBody))`) and invokes the exact
 * same signature-verified `processCashfreeWebhook` path.
 */
export async function POST(req: Request) {
  const allowDevOrDemo =
    process.env.NODE_ENV !== "production" || isDemoFallbackEnabled();
  if (!allowDevOrDemo || isCashfreeConfigured() || isRazorpayConfigured()) {
    return NextResponse.json({ error: "Not available" }, { status: 404 });
  }

  const body = (await req.json()) as {
    gatewayOrderId?: string;
    razorpayOrderId?: string;
  };
  const orderId = body.gatewayOrderId || body.razorpayOrderId;
  if (!orderId) {
    return NextResponse.json(
      { error: "gatewayOrderId required" },
      { status: 400 }
    );
  }

  const secret =
    serverEnv.cashfreeWebhookSecret &&
    !serverEnv.cashfreeWebhookSecret.includes("xxxx")
      ? serverEnv.cashfreeWebhookSecret
      : "dev_local_cashfree_webhook_secret";

  if (
    !process.env.CASHFREE_WEBHOOK_SECRET ||
    process.env.CASHFREE_WEBHOOK_SECRET.includes("xxxx")
  ) {
    process.env.CASHFREE_WEBHOOK_SECRET = secret;
  }

  const timestamp = String(Date.now());
  const payload = JSON.stringify({
    type: "PAYMENT_SUCCESS_WEBHOOK",
    event_time: new Date().toISOString(),
    data: {
      order: {
        order_id: orderId,
        order_currency: "INR",
      },
      payment: {
        cf_payment_id: `cf_mock_${Date.now()}`,
        payment_status: "SUCCESS",
        payment_group: "upi",
      },
    },
  });

  const signature = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}${payload}`, "utf8")
    .digest("base64");

  const result = await processCashfreeWebhook(payload, timestamp, signature);
  return NextResponse.json(result);
}
