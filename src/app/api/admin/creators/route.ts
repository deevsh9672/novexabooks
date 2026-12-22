import { NextResponse } from "next/server";
import { tryConnectDB } from "@/server/lib/db";
import { readDemoDb } from "@/server/lib/demo-store";
import { requireAdmin } from "@/server/services/auth.service";
import { Creator, CreatorWithdrawal } from "@/server/models";
import { sanitizeCreatorForClient } from "@/server/services/creator.service";
import { round2 } from "@/lib/pricing";

export async function GET() {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const conn = await tryConnectDB();
  let creatorsRaw = [];
  let withdrawalsRaw = [];

  if (!conn) {
    const db = readDemoDb();
    creatorsRaw = db.creators;
    withdrawalsRaw = db.creatorWithdrawals;
  } else {
    [creatorsRaw, withdrawalsRaw] = await Promise.all([
      Creator.find({}).sort({ createdAt: -1 }).lean(),
      CreatorWithdrawal.find({}).sort({ createdAt: -1 }).limit(100).lean(),
    ]);
  }

  const creators = creatorsRaw.map(sanitizeCreatorForClient);

  const creatorMap = new Map(creators.map((c) => [c._id, c]));
  const withdrawals = withdrawalsRaw.map((w) => {
    const cId = String((w as { creatorId: unknown }).creatorId);
    const matched = creatorMap.get(cId);
    return {
      ...w,
      _id: String((w as { _id: unknown })._id),
      creatorId: cId,
      creatorName: matched?.name || "Creator",
      creatorEmail: matched?.email || "",
      creatorSlug: matched?.creatorSlug || "",
    };
  });

  const metrics = {
    totalCreators: creators.length,
    eligibleCreators: creators.filter((c) => c.eligibilityStatus === "eligible")
      .length,
    pendingVerification: creators.filter(
      (c) => c.eligibilityStatus === "pending"
    ).length,
    totalBookSales: creators.reduce(
      (sum, c) => sum + Number((c.stats as { totalSalesCount?: number }).totalSalesCount || 0),
      0
    ),
    instagramSales: creators.reduce(
      (sum, c) => sum + Number((c.stats as { instagramSales?: number }).instagramSales || 0),
      0
    ),
    facebookSales: creators.reduce(
      (sum, c) => sum + Number((c.stats as { facebookSales?: number }).facebookSales || 0),
      0
    ),
    youtubeSales: creators.reduce(
      (sum, c) => sum + Number((c.stats as { youtubeSales?: number }).youtubeSales || 0),
      0
    ),
    directSales: creators.reduce(
      (sum, c) => sum + Number((c.stats as { directSales?: number }).directSales || 0),
      0
    ),
    totalCommissionInr: round2(
      creators.reduce(
        (sum, c) =>
          sum + Number((c.stats as { totalEarningsInr?: number }).totalEarningsInr || 0),
        0
      )
    ),
    pendingWithdrawalsCount: withdrawals.filter(
      (w) => (w as { status: string }).status === "pending" || (w as { status: string }).status === "approved"
    ).length,
    pendingWithdrawalsInr: round2(
      withdrawals
        .filter(
          (w) => (w as { status: string }).status === "pending" || (w as { status: string }).status === "approved"
        )
        .reduce((sum, w) => sum + Number((w as { amountInr?: number }).amountInr || 0), 0)
    ),
    completedPaymentsCount: withdrawals.filter(
      (w) => (w as { status: string }).status === "paid"
    ).length,
    completedPaymentsInr: round2(
      withdrawals
        .filter((w) => (w as { status: string }).status === "paid")
        .reduce((sum, w) => sum + Number((w as { amountInr?: number }).amountInr || 0), 0)
    ),
  };

  return NextResponse.json({ metrics, creators, withdrawals });
}
