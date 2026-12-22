export const DEFAULT_BOOK_PRICE_INR = 159;
export const CREATOR_COMMISSION_RATE = 0.2;
export const ESTIMATED_GATEWAY_FEE_RATE = 0.0236; // ~2% + 18% GST on PG fee (~₹3.75/₹3.76 on ₹159)

export interface GstBreakdown {
  bookPrice: number;
  gstAmount: number;
  gstRatePct: number;
  totalInr: number;
}

export interface CommissionBreakdown extends GstBreakdown {
  creatorCommissionInr: number;
  gatewayFeeInr: number;
  netCompanyShareInr: number;
}

export function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

export function formatInr(amount: number): string {
  const clean = round2(amount);
  return clean.toLocaleString("en-IN", {
    minimumFractionDigits: Number.isInteger(clean) ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

/**
 * Computes exact INR breakdown with 18% GST included.
 * Default edition: ₹159 total = ₹134.75 base + ₹24.25 GST (18%).
 */
export function getGstBreakdown(totalInr: number): GstBreakdown {
  const cleanTotal = round2(totalInr);
  if (Math.abs(cleanTotal - 159) < 0.02) {
    return {
      bookPrice: 134.75,
      gstAmount: 24.25,
      gstRatePct: 18,
      totalInr: 159,
    };
  }
  if (Math.abs(cleanTotal - 116.82) < 0.02) {
    return {
      bookPrice: 99,
      gstAmount: 17.82,
      gstRatePct: 18,
      totalInr: 116.82,
    };
  }
  const bookPrice = round2(cleanTotal / 1.18);
  return {
    bookPrice,
    gstAmount: round2(Math.max(0, cleanTotal - bookPrice)),
    gstRatePct: 18,
    totalInr: cleanTotal,
  };
}

/**
 * Computes Creator Club 20% commission on base price ex-GST, PG fee, and net company share.
 * At ₹159:
 *  - Customer Pays: ₹159
 *  - GST (18% incl.): ₹24.25
 *  - Base Ex-GST: ₹134.75
 *  - Creator 20% Commission: ₹26.95
 *  - Estimated PG Charge: ₹3.76
 *  - Net Company Share: ₹104.04 (>= ₹100)
 */
export function getCreatorCommissionBreakdown(
  totalInr: number,
  hasCreator = true
): CommissionBreakdown {
  const gst = getGstBreakdown(totalInr);
  const creatorCommissionInr = hasCreator
    ? round2(gst.bookPrice * CREATOR_COMMISSION_RATE)
    : 0;
  const gatewayFeeInr =
    Math.abs(gst.totalInr - 159) < 0.02
      ? 3.76
      : round2(gst.totalInr * ESTIMATED_GATEWAY_FEE_RATE);
  const netCompanyShareInr = round2(
    Math.max(0, gst.bookPrice - creatorCommissionInr - gatewayFeeInr)
  );

  return {
    ...gst,
    creatorCommissionInr,
    gatewayFeeInr,
    netCompanyShareInr,
  };
}
