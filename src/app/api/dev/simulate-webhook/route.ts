import crypto from "crypto";
import { NextResponse } from "next/server";
import { serverEnv } from "@/server/lib/env";
import { isDemoFallbackEnabled } from "@/server/lib/demo-store";
import { isRazorpayConfigured } from "@/server/services/razorpay.service";
import { processRazorpayWebhook } from "@/server/services/order.service";

/**
 * Local development / demo helper ONLY: signs a Razorpay `payment.captured` payload
 * with the configured RAZORPAY_WEBHOOK_SECRET and invokes the exact same
 * signature-verified `processRazorpayWebhook` path. Disabled unless non-prod or ALLOW_DEMO_FALLBACK=true.
 */
export async function POST(req: Request) {
  const allowDevOrDemo =
    process.env.NODE_ENV !== "production" || isDemoFallbackEnabled();
  if (!allowDevOrDemo || isRazorpayConfigured()) {
    return NextResponse.json({ error: "Not available" }, { status: 404 });
  }

  const { razorpayOrderId } = (await req.json()) as { razorpayOrderId?: string };
  if (!razorpayOrderId) {
    return NextResponse.json(
      { error: "razorpayOrderId required" },
      { status: 400 }
    );
  }

  const secret =
    serverEnv.razorpayWebhookSecret &&
    !serverEnv.razorpayWebhookSecret.includes("xxxx")
      ? serverEnv.razorpayWebhookSecret
      : "dev_local_webhook_secret";

  // Ensure local env uses matching secret during dev simulation
  if (!process.env.RAZORPAY_WEBHOOK_SECRET || process.env.RAZORPAY_WEBHOOK_SECRET.includes("xxxx")) {
    process.env.RAZORPAY_WEBHOOK_SECRET = secret;
  }

  const payload = JSON.stringify({
    entity: "event",
    event: "payment.captured",
    payload: {
      payment: {
        entity: {
          id: `pay_mock_${Date.now()}`,
          order_id: razorpayOrderId,
          status: "captured",
        },
      },
    },
  });

  const signature = crypto
    .createHmac("sha256", secret)
    .update(payload, "utf8")
    .digest("hex");

  const result = await processRazorpayWebhook(payload, signature);
  return NextResponse.json(result);
}
