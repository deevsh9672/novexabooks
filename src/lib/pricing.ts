export interface GstBreakdown {
  bookPrice: number;
  gstAmount: number;
  gstRatePct: number;
  totalInr: number;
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
 * For launch edition ₹99 base + 18% GST: 99 + 17.82 = ₹116.82 total.
 */
export function getGstBreakdown(totalInr: number): GstBreakdown {
  const cleanTotal = round2(totalInr);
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
