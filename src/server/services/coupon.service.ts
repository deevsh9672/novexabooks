import { Coupon, type ICoupon } from "../models";
import { tryConnectDB } from "../lib/db";
import { readDemoDb, type DemoCoupon } from "../lib/demo-store";

export interface CouponEvaluation {
  valid: boolean;
  reason?: string;
  coupon?: Pick<ICoupon, "code" | "type" | "value"> | DemoCoupon;
  discountAmount: number;
  finalAmount: number;
}

export function calculateCouponDiscount(
  basePriceInr: number,
  coupon: {
    type: "percent" | "flat";
    value: number;
    active: boolean;
    expiry?: Date | string;
    usageLimit: number;
    usedCount: number;
  }
): { valid: boolean; reason?: string; discountAmount: number; finalAmount: number } {
  if (!coupon.active) {
    return {
      valid: false,
      reason: "This coupon is no longer active.",
      discountAmount: 0,
      finalAmount: basePriceInr,
    };
  }
  if (coupon.expiry && new Date(coupon.expiry).getTime() < Date.now()) {
    return {
      valid: false,
      reason: "This coupon has expired.",
      discountAmount: 0,
      finalAmount: basePriceInr,
    };
  }
  if (coupon.usedCount >= coupon.usageLimit) {
    return {
      valid: false,
      reason: "This coupon usage limit has been reached.",
      discountAmount: 0,
      finalAmount: basePriceInr,
    };
  }

  const rawDiscount =
    coupon.type === "percent"
      ? Math.round((basePriceInr * coupon.value) / 100)
      : Math.round(coupon.value);

  const discountAmount = Math.max(0, Math.min(rawDiscount, basePriceInr - 1));
  const finalAmount = Math.max(
    1,
    Math.round((basePriceInr - discountAmount) * 100) / 100
  );

  return { valid: true, discountAmount, finalAmount };
}

export async function validateCouponForPrice(
  code: string,
  basePriceInr: number
): Promise<CouponEvaluation> {
  const normalized = code.trim().toUpperCase();
  const conn = await tryConnectDB();
  if (!conn) {
    const db = readDemoDb();
    const coupon = db.coupons.find((c) => c.code === normalized);
    if (!coupon) {
      return {
        valid: false,
        reason: "Invalid coupon code.",
        discountAmount: 0,
        finalAmount: basePriceInr,
      };
    }
    const calc = calculateCouponDiscount(basePriceInr, coupon);
    return { ...calc, coupon };
  }

  const coupon = await Coupon.findOne({ code: normalized });
  if (!coupon) {
    return {
      valid: false,
      reason: "Invalid coupon code.",
      discountAmount: 0,
      finalAmount: basePriceInr,
    };
  }
  const calc = calculateCouponDiscount(basePriceInr, coupon);
  return { ...calc, coupon };
}
