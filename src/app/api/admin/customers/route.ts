import { NextResponse } from "next/server";
import { tryConnectDB } from "@/server/lib/db";
import { readDemoDb } from "@/server/lib/demo-store";
import { requireAdmin } from "@/server/services/auth.service";
import { Order, User } from "@/server/models";

export async function GET() {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const conn = await tryConnectDB();
  if (!conn) {
    const db = readDemoDb();
    const spendMap = new Map<string, { orders: number; totalSpent: number }>();
    for (const o of db.orders) {
      if (o.status !== "paid") continue;
      const prev = spendMap.get(o.user) || { orders: 0, totalSpent: 0 };
      spendMap.set(o.user, {
        orders: prev.orders + 1,
        totalSpent: prev.totalSpent + o.amount,
      });
    }
    const customers = db.users
      .filter((u) => u.role === "customer")
      .map(({ passwordHash: _omit, ...u }) => {
        const stats = spendMap.get(u._id) || { orders: 0, totalSpent: 0 };
        return {
          ...u,
          paidOrders: stats.orders,
          totalSpent: stats.totalSpent,
        };
      });
    return NextResponse.json({ customers });
  }

  const [users, paidOrders] = await Promise.all([
    User.find({ role: "customer" })
      .select("-passwordHash")
      .sort({ createdAt: -1 })
      .limit(200)
      .lean(),
    Order.find({ status: "paid" }).select("user amount").lean(),
  ]);

  const spendMap = new Map<string, { orders: number; totalSpent: number }>();
  for (const o of paidOrders) {
    const uid = String(o.user);
    const prev = spendMap.get(uid) || { orders: 0, totalSpent: 0 };
    spendMap.set(uid, {
      orders: prev.orders + 1,
      totalSpent: prev.totalSpent + o.amount,
    });
  }

  const customers = users.map((u) => {
    const stats = spendMap.get(String(u._id)) || { orders: 0, totalSpent: 0 };
    return {
      ...u,
      paidOrders: stats.orders,
      totalSpent: stats.totalSpent,
    };
  });

  return NextResponse.json({ customers });
}
