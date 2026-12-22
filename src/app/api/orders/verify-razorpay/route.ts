import { NextResponse } from "next/server";
import { z } from "zod";
import { resolveSiteOrigin } from "@/server/lib/env";
import { checkRateLimit, getClientIp } from "@/server/lib/rate-limit";
import { verifyRazorpayCheckoutPayment } from "@/server/services/order.service";

const verifySchema = z.object({
  razorpay_order_id: z.string().min(5),
  razorpay_payment_id: z.string().min(5),
  razorpay_signature: z.string().min(10),
});

/**
 * Server-side Razorpay payment verification endpoint.
 * Never trusts client flags alone: validates HMAC-SHA256 signature AND
 * confirms payment status directly via Razorpay Server API before settling access.
 */
export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`rzp-verify:${ip}`, 30, 10 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many verification attempts." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = verifySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Missing Razorpay verification parameters" },
        { status: 400 }
      );
    }

    const { siteUrl } = resolveSiteOrigin(req);
    const result = await verifyRazorpayCheckoutPayment({
      razorpayOrderId: parsed.data.razorpay_order_id,
      razorpayPaymentId: parsed.data.razorpay_payment_id,
      razorpaySignature: parsed.data.razorpay_signature,
      siteUrl,
    });

    return NextResponse.json(result, { status: 200 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Payment verification failed";
    const status = msg === "INVALID_PAYMENT_SIGNATURE" ? 401 : 400;
    return NextResponse.json({ error: msg }, { status });
  }
}
