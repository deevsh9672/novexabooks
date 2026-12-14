import { NextResponse } from "next/server";
import { tryConnectDB } from "@/server/lib/db";
import { readDemoDb } from "@/server/lib/demo-store";
import { validateCouponSchema } from "@/server/lib/validation";
import { Product } from "@/server/models";
import { validateCouponForPrice } from "@/server/services/coupon.service";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = validateCouponSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { valid: false, error: parsed.error.issues[0]?.message || "Invalid code" },
        { status: 400 }
      );
    }

    const conn = await tryConnectDB();
    let price = 116.82;
    if (!conn) {
      const db = readDemoDb();
      const product = db.products.find((p) => p._id === parsed.data.productId);
      if (!product) {
        return NextResponse.json(
          { valid: false, error: "Product not found" },
          { status: 404 }
        );
      }
      price = product.price;
    } else {
      const product = await Product.findById(parsed.data.productId).lean();
      if (!product) {
        return NextResponse.json(
          { valid: false, error: "Product not found" },
          { status: 404 }
        );
      }
      price = product.price;
    }

    const result = await validateCouponForPrice(parsed.data.code, price);
    return NextResponse.json({
      valid: result.valid,
      code: result.coupon?.code,
      reason: result.reason,
      discountAmount: result.discountAmount,
      finalAmount: result.finalAmount,
    });
  } catch {
    return NextResponse.json(
      { valid: false, error: "Unable to validate coupon" },
      { status: 500 }
    );
  }
}
