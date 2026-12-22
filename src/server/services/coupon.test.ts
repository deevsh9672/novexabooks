import { describe, expect, it } from "vitest";
import { calculateCouponDiscount } from "./coupon.service";
import { getGstBreakdown } from "@/lib/pricing";

describe("coupon discount calculator", () => {
  it("calculates percentage discount accurately", () => {
    const res = calculateCouponDiscount(500, {
      type: "percent",
      value: 10,
      active: true,
      usageLimit: 100,
      usedCount: 0,
    });
    expect(res.valid).toBe(true);
    expect(res.discountAmount).toBe(50);
    expect(res.finalAmount).toBe(450);
  });

  it("calculates flat discount and preserves minimum ₹1 payable", () => {
    const res = calculateCouponDiscount(499, {
      type: "flat",
      value: 1000,
      active: true,
      usageLimit: 10,
      usedCount: 0,
    });
    expect(res.valid).toBe(true);
    expect(res.discountAmount).toBe(498);
    expect(res.finalAmount).toBe(1);
  });

  it("rejects inactive, expired, or exhausted coupons", () => {
    expect(
      calculateCouponDiscount(499, {
        type: "flat",
        value: 100,
        active: false,
        usageLimit: 10,
        usedCount: 0,
      }).valid
    ).toBe(false);

    expect(
      calculateCouponDiscount(499, {
        type: "flat",
        value: 100,
        active: true,
        expiry: new Date(Date.now() - 10_000),
        usageLimit: 10,
        usedCount: 0,
      }).valid
    ).toBe(false);

    expect(
      calculateCouponDiscount(499, {
        type: "flat",
        value: 100,
        active: true,
        usageLimit: 5,
        usedCount: 5,
      }).valid
    ).toBe(false);
  });

  it("computes exact ₹99 book price + 18% GST = ₹116.82 breakdown", () => {
    expect(getGstBreakdown(116.82)).toEqual({
      bookPrice: 99,
      gstAmount: 17.82,
      gstRatePct: 18,
      totalInr: 116.82,
    });
  });

  it("computes exact ₹159 Creator Club sale price with 18% GST included", () => {
    expect(getGstBreakdown(159)).toEqual({
      bookPrice: 134.75,
      gstAmount: 24.25,
      gstRatePct: 18,
      totalInr: 159,
    });
  });
});
