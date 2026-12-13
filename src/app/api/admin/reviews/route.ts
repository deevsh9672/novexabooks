import { NextResponse } from "next/server";
import { tryConnectDB } from "@/server/lib/db";
import { readDemoDb } from "@/server/lib/demo-store";
import { requireAdmin } from "@/server/services/auth.service";
import { Review } from "@/server/models";

export async function GET() {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const conn = await tryConnectDB();
  if (!conn) {
    const db = readDemoDb();
    const reviews = db.reviews.map((r) => {
      const product = db.products.find((p) => p._id === r.productId);
      return {
        ...r,
        productId: product ? { title: product.title } : undefined,
      };
    });
    return NextResponse.json({ reviews });
  }

  const reviews = await Review.find()
    .populate("productId", "title")
    .sort({ createdAt: -1 })
    .lean();
  return NextResponse.json({ reviews });
}
