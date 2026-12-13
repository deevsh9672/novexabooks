import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { tryConnectDB } from "@/server/lib/db";
import { readDemoDb } from "@/server/lib/demo-store";
import { verifySignedPayload } from "@/server/lib/crypto";
import { serverEnv } from "@/server/lib/env";
import { Order, Product } from "@/server/models";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const razorpayOrderId = searchParams.get("orderId") || "";
  if (!razorpayOrderId) {
    return NextResponse.json({ error: "Missing orderId" }, { status: 400 });
  }

  const cookieStore = await cookies();
  const pendingCookie = cookieStore.get("sovereign_pending_order")?.value;
  const verifiedPending = pendingCookie
    ? verifySignedPayload<{ razorpayOrderId: string }>(
        pendingCookie,
        serverEnv.appSecret
      )
    : null;

  const conn = await tryConnectDB();
  if (!conn) {
    const db = readDemoDb();
    const order = db.orders.find((o) => o.razorpayOrderId === razorpayOrderId);
    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }
    const product = db.products.find((p) => p._id === order.productId);
    const canAutoEnter =
      order.status === "paid" &&
      verifiedPending?.razorpayOrderId === order.razorpayOrderId;

    return NextResponse.json({
      status: order.status,
      orderNumber: order.orderNumber,
      amountInr: order.amount,
      productTitle: product?.title || "Digital Edition",
      canAutoEnter,
    });
  }

  const order = await Order.findOne({ razorpayOrderId }).lean();
  if (!order) {
    return NextResponse.json({ error: "Order not found" }, { status: 404 });
  }

  const product = await Product.findById(order.productId).lean();
  const canAutoEnter =
    order.status === "paid" &&
    verifiedPending?.razorpayOrderId === order.razorpayOrderId;

  return NextResponse.json({
    status: order.status,
    orderNumber: order.orderNumber,
    amountInr: order.amount,
    productTitle: product?.title || "Digital Edition",
    canAutoEnter,
  });
}
