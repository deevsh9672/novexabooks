import { NextResponse } from "next/server";
import { tryConnectDB } from "@/server/lib/db";
import { readDemoDb } from "@/server/lib/demo-store";
import { requireAdmin } from "@/server/services/auth.service";
import { Order, Product, Subscriber, User } from "@/server/models";

export async function GET() {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const d7 = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const d30 = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);

  const conn = await tryConnectDB();
  let paidOrders: Array<{ amount: number; paidAt?: Date | string; createdAt: Date | string }> = [];
  let totalOrders = 0;
  let totalCustomers = 0;
  let totalSubscribers = 0;
  let totalProducts = 0;

  if (!conn) {
    const db = readDemoDb();
    paidOrders = db.orders.filter((o) => o.status === "paid");
    totalOrders = db.orders.length;
    totalCustomers = db.users.filter((u) => u.role === "customer").length;
    totalSubscribers = db.subscribers.length;
    totalProducts = db.products.length;
  } else {
    [paidOrders, totalOrders, totalCustomers, totalSubscribers, totalProducts] =
      await Promise.all([
        Order.find({ status: "paid" }).select("amount paidAt createdAt").lean(),
        Order.countDocuments(),
        User.countDocuments({ role: "customer" }),
        Subscriber.countDocuments(),
        Product.countDocuments(),
      ]);
  }

  let revenueAll = 0;
  let revenueToday = 0;
  let revenue7d = 0;
  let revenue30d = 0;
  let ordersToday = 0;
  let orders7d = 0;
  let orders30d = 0;

  for (const o of paidOrders) {
    const dt = new Date(o.paidAt || o.createdAt);
    revenueAll += o.amount;
    if (dt >= startToday) {
      revenueToday += o.amount;
      ordersToday += 1;
    }
    if (dt >= d7) {
      revenue7d += o.amount;
      orders7d += 1;
    }
    if (dt >= d30) {
      revenue30d += o.amount;
      orders30d += 1;
    }
  }

  const conversionRate =
    totalOrders > 0
      ? Number(((paidOrders.length / totalOrders) * 100).toFixed(1))
      : 0;

  return NextResponse.json({
    revenueAll,
    revenueToday,
    revenue7d,
    revenue30d,
    paidOrdersCount: paidOrders.length,
    totalOrdersCount: totalOrders,
    ordersToday,
    orders7d,
    orders30d,
    conversionRate,
    totalCustomers,
    totalSubscribers,
    totalProducts,
  });
}
