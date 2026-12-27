import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/server/lib/rate-limit";
import { safeApiError } from "@/server/lib/security";
import { processRazorpayWebhook } from "@/server/services/order.service";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`webhook:${ip}`, 120, 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Rate limited" }, { status: 429 });
    }

    const signature = req.headers.get("x-razorpay-signature") || "";
    const rawBody = await req.text();

    if (!signature || !rawBody) {
      return NextResponse.json(
        { error: "Missing signature or payload" },
        { status: 400 }
      );
    }

    const result = await processRazorpayWebhook(rawBody, signature);
    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Webhook error";
    if (msg === "INVALID_WEBHOOK_SIGNATURE") {
      return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
    }
    return NextResponse.json(
      { error: safeApiError(err, "Webhook processing failed") },
      { status: 400 }
    );
  }
}
