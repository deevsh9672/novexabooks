import { NextResponse } from "next/server";
import { checkoutSchema } from "@/server/lib/validation";
import { checkRateLimit, getClientIp } from "@/server/lib/rate-limit";
import { createCheckoutOrder } from "@/server/services/order.service";
import { signPayload } from "@/server/lib/crypto";
import { resolveSiteOrigin, serverEnv } from "@/server/lib/env";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`checkout:${ip}`, 15, 10 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many checkout attempts. Please wait a few minutes." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await req.json();
    const parsed = checkoutSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid checkout input" },
        { status: 400 }
      );
    }

    const { siteUrl, isHttps } = resolveSiteOrigin(req);
    const result = await createCheckoutOrder({ ...parsed.data, siteUrl });

    // Bind a short-lived HttpOnly nonce cookie to this browser session so
    // /thank-you can auto-open the reader ONLY after server payment verification.
    const pendingToken = signPayload(
      { gatewayOrderId: result.gatewayOrderId },
      serverEnv.appSecret,
      60 * 60
    );

    const res = NextResponse.json(result, { status: 201 });
    res.cookies.set("sovereign_pending_order", pendingToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 3600,
    });
    return res;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Checkout failed";
    if (message === "PRODUCT_NOT_FOUND") {
      return NextResponse.json({ error: "Product not found." }, { status: 404 });
    }
    const statusCode =
      message.includes("temporarily busy") || message.includes("timed out")
        ? 503
        : 400;
    return NextResponse.json({ error: message }, { status: statusCode });
  }
}
