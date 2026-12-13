import { NextResponse } from "next/server";
import { tryConnectDB } from "@/server/lib/db";
import { newDemoId, readDemoDb, writeDemoDb } from "@/server/lib/demo-store";
import { requireAdmin } from "@/server/services/auth.service";
import { couponCreateSchema } from "@/server/lib/validation";
import { Coupon } from "@/server/models";

export async function GET() {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const conn = await tryConnectDB();
  if (!conn) {
    return NextResponse.json({ coupons: readDemoDb().coupons });
  }

  const coupons = await Coupon.find().sort({ createdAt: -1 }).lean();
  return NextResponse.json({ coupons });
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = couponCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid coupon" },
      { status: 400 }
    );
  }

  const conn = await tryConnectDB();
  if (!conn) {
    const db = readDemoDb();
    if (db.coupons.some((c) => c.code === parsed.data.code)) {
      return NextResponse.json(
        { error: "Coupon code already exists" },
        { status: 400 }
      );
    }
    const coupon = {
      _id: newDemoId(),
      code: parsed.data.code,
      type: parsed.data.type,
      value: parsed.data.value,
      expiry: parsed.data.expiry,
      usageLimit: parsed.data.usageLimit,
      usedCount: 0,
      active: parsed.data.active,
      createdAt: new Date().toISOString(),
    };
    db.coupons.unshift(coupon);
    writeDemoDb(db);
    return NextResponse.json({ coupon }, { status: 201 });
  }

  const coupon = await Coupon.create({
    ...parsed.data,
    expiry: parsed.data.expiry ? new Date(parsed.data.expiry) : undefined,
  });
  return NextResponse.json({ coupon }, { status: 201 });
}
