import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { tryConnectDB } from "@/server/lib/db";
import { readDemoDb } from "@/server/lib/demo-store";
import { verifySignedPayload } from "@/server/lib/crypto";
import { resolveSiteOrigin, serverEnv } from "@/server/lib/env";
import { checkRateLimit, getClientIp } from "@/server/lib/rate-limit";
import { Order, Product } from "@/server/models";
import { reconcilePendingOrder } from "@/server/services/order.service";

export async function GET(req: Request) {
  const rl = checkRateLimit(`order-status:${getClientIp(req)}`, 45, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many status requests" }, { status: 429 });
  }

  const { searchParams } = new URL(req.url);
  const orderId = (searchParams.get("orderId") || "").trim();
  if (!orderId || orderId.length < 6 || orderId.length > 120) {
    return NextResponse.json({ error: "Invalid orderId" }, { status: 400 });
  }

  const { siteUrl } = resolveSiteOrigin(req);
  const cookieStore = await cookies();
  const pendingCookie = cookieStore.get("sovereign_pending_order")?.value;
  const verifiedPending = pendingCookie
    ? verifySignedPayload<{ gatewayOrderId?: string; razorpayOrderId?: string }>(
        pendingCookie,
        serverEnv.appSecret
      )
    : null;

  const pendingMatchId =
    verifiedPending?.gatewayOrderId || verifiedPending?.razorpayOrderId;

  const conn = await tryConnectDB();
  if (!conn) {
    let db = readDemoDb();
    let order = db.orders.find(
      (o) =>
        o.gatewayOrderId === orderId ||
        o.razorpayOrderId === orderId ||
        o.orderNumber === orderId
    );
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    if (order.status === "pending") {
      await reconcilePendingOrder(orderId, siteUrl);
      db = readDemoDb();
      order =
        db.orders.find(
          (o) =>
            o.gatewayOrderId === orderId ||
            o.razorpayOrderId === orderId ||
            o.orderNumber === orderId
        ) || order;
    }
    const product = db.products.find((p) => p._id === order.productId);
    const resolvedGatewayId = order.gatewayOrderId || order.razorpayOrderId;
    const canAutoEnter =
      order.status === "paid" && pendingMatchId === resolvedGatewayId;

    return NextResponse.json({
      status: order.status,
      orderNumber: order.orderNumber,
      amountInr: order.amount,
      productTitle: product?.title || "Digital Edition",
      canAutoEnter,
    });
  }

  let order = await Order.findOne({
    $or: [
      { gatewayOrderId: orderId },
      { razorpayOrderId: orderId },
      { orderNumber: orderId },
    ],
  }).lean();
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  if (order.status === "pending") {
    const reconciled = await reconcilePendingOrder(orderId, siteUrl);
    if (reconciled.checked && reconciled.status !== "pending") {
      order =
        (await Order.findById(order._id).lean()) || order;
    }
  }

  const product = await Product.findById(order.productId).lean();
  const resolvedGatewayId = order.gatewayOrderId || order.razorpayOrderId;
  const canAutoEnter =
    order.status === "paid" && pendingMatchId === resolvedGatewayId;

  return NextResponse.json({
    status: order.status,
    orderNumber: order.orderNumber,
    amountInr: order.amount,
    productTitle: product?.title || "Digital Edition",
    canAutoEnter,
  });
}
