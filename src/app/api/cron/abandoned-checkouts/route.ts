import { NextResponse } from "next/server";
import { connectDB } from "@/server/lib/db";
import { serverEnv } from "@/server/lib/env";
import { timingSafeEqualHex, sha256 } from "@/server/lib/crypto";
import { Order, Product, User } from "@/server/models";
import { brandConfig } from "@/config/brand";
import { sendAbandonedCheckoutEmail } from "@/server/services/email.service";

/**
 * Sends a 1-hour abandoned checkout reminder for pending orders.
 * Protected by `Authorization: Bearer <CRON_SECRET>`.
 */
export async function POST(req: Request) {
  const auth = req.headers.get("authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7).trim() : "";

  if (
    !token ||
    !timingSafeEqualHex(sha256(token), sha256(serverEnv.cronSecret))
  ) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectDB();

  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
  const twentyFourHoursAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);

  const staleOrders = await Order.find({
    status: "pending",
    abandonedEmailSentAt: { $exists: false },
    createdAt: { $lte: oneHourAgo, $gte: twentyFourHoursAgo },
  }).limit(50);

  let sentCount = 0;

  for (const order of staleOrders) {
    // Skip if customer already completed a paid order for the same product
    const alreadyPaid = await Order.exists({
      user: order.user,
      productId: order.productId,
      status: "paid",
    });

    if (alreadyPaid) {
      order.abandonedEmailSentAt = new Date();
      await order.save();
      continue;
    }

    const [user, product] = await Promise.all([
      User.findById(order.user),
      Product.findById(order.productId),
    ]);

    if (user && product) {
      const checkoutUrl = `${brandConfig.siteUrl.replace(/\/+$/, "")}/checkout`;
      await sendAbandonedCheckoutEmail({
        to: user.email,
        customerName: user.name,
        productTitle: product.title,
        checkoutUrl,
        couponCode: "SOVEREIGN10",
      }).catch((err) => console.error("Abandoned email failed:", err));
      sentCount += 1;
    }

    order.abandonedEmailSentAt = new Date();
    await order.save();
  }

  return NextResponse.json({
    ok: true,
    scanned: staleOrders.length,
    sentCount,
  });
}
