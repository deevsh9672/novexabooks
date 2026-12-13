import { NextResponse } from "next/server";
import { tryConnectDB } from "@/server/lib/db";
import { readDemoDb } from "@/server/lib/demo-store";
import { requireAdmin } from "@/server/services/auth.service";
import { Order } from "@/server/models";

export async function GET(req: Request) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");

  const conn = await tryConnectDB();
  if (!conn) {
    const db = readDemoDb();
    const filtered =
      status && status !== "all"
        ? db.orders.filter((o) => o.status === status)
        : db.orders;

    const orders = filtered.map((o) => {
      const user = db.users.find((u) => u._id === o.user);
      const product = db.products.find((p) => p._id === o.productId);
      return {
        ...o,
        user: user
          ? { name: user.name, email: user.email, phone: user.phone }
          : undefined,
        productId: product
          ? { title: product.title, slug: product.slug }
          : undefined,
      };
    });
    return NextResponse.json({ orders });
  }

  const filter: Record<string, unknown> = {};
  if (status && status !== "all") {
    filter.status = status;
  }

  const orders = await Order.find(filter)
    .populate("user", "name email phone")
    .populate("productId", "title slug")
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();

  return NextResponse.json({ orders });
}
