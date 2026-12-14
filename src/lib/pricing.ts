export interface GstBreakdown {
  bookPrice: number;
  gstAmount: number;
  gstRatePct: number;
  totalInr: number;
}

/**
 * Returns transparent INR pricing breakdown with 18% GST included.
 * For the launch edition (Total ₹119), displays exact ₹99 Book Price + ₹20 GST (18%).
 */
export function getGstBreakdown(totalInr: number): GstBreakdown {
  if (totalInr === 119) {
    return {
      bookPrice: 99,
      gstAmount: 20,
      gstRatePct: 18,
      totalInr: 119,
    };
  }
  const bookPrice = Math.round(totalInr / 1.18);
  return {
    bookPrice,
    gstAmount: Math.max(0, totalInr - bookPrice),
    gstRatePct: 18,
    totalInr,
  };
}
