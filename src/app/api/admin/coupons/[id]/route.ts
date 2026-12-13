import { NextResponse } from "next/server";
import { tryConnectDB } from "@/server/lib/db";
import { readDemoDb, writeDemoDb } from "@/server/lib/demo-store";
import { requireAdmin } from "@/server/services/auth.service";
import { Coupon } from "@/server/models";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const { active } = (await req.json()) as { active?: boolean };

  const conn = await tryConnectDB();
  if (!conn) {
    const db = readDemoDb();
    const coupon = db.coupons.find((c) => c._id === id);
    if (!coupon) {
      return NextResponse.json({ error: "Coupon not found" }, { status: 404 });
    }
    coupon.active = Boolean(active);
    writeDemoDb(db);
    return NextResponse.json({ coupon });
  }

  const coupon = await Coupon.findByIdAndUpdate(
    id,
    { $set: { active: Boolean(active) } },
    { new: true }
  );
  return NextResponse.json({ coupon });
}
