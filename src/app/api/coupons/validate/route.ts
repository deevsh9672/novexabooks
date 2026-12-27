import { NextResponse } from "next/server";
import { tryConnectDB } from "@/server/lib/db";
import { readDemoDb } from "@/server/lib/demo-store";
import { validateCouponSchema } from "@/server/lib/validation";
import { checkRateLimit, getClientIp } from "@/server/lib/rate-limit";
import { Product } from "@/server/models";
import { validateCouponForPrice } from "@/server/services/coupon.service";

export async function POST(req: Request) {
  try {
    const rl = checkRateLimit(`coupon:${getClientIp(req)}`, 30, 10 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { valid: false, error: "Too many coupon checks. Please wait." },
        { status: 429 }
      );
    }
    const body = await req.json();
    const parsed = validateCouponSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { valid: false, error: parsed.error.issues[0]?.message || "Invalid code" },
        { status: 400 }
      );
    }

    const conn = await tryConnectDB();
    let price = 159;
    if (!conn) {
      const db = readDemoDb();
      const product =
        db.products.find((p) => p._id === parsed.data.productId && p.published) ||
        db.products.find((p) => p.published && p.featured) ||
        db.products.find((p) => p.published);
      if (!product) {
        return NextResponse.json(
          { valid: false, error: "Product not found" },
          { status: 404 }
        );
      }
      price = product.price;
    } else {
      let product = /^[a-f0-9]{24}$/i.test(parsed.data.productId)
        ? await Product.findById(parsed.data.productId).lean()
        : null;
      if (!product || !product.published) {
        product =
          (await Product.findOne({ published: true, featured: true })
            .sort({ createdAt: -1 })
            .lean()) ||
          (await Product.findOne({ published: true })
            .sort({ createdAt: -1 })
            .lean());
      }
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
