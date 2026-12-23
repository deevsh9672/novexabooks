import { NextResponse } from "next/server";
import { resolveSiteOrigin, serverEnv } from "@/server/lib/env";
import { tryConnectDB } from "@/server/lib/db";
import { readDemoDb } from "@/server/lib/demo-store";
import { getCreatorCommissionBreakdown } from "@/lib/pricing";
import {
  CommentAutomationLog,
  CreatorWithdrawal,
  Product,
} from "@/server/models";
import {
  getVerifiedCreator,
  sanitizeCreatorForClient,
} from "@/server/services/creator.service";

export async function GET(req: Request) {
  const ctx = await getVerifiedCreator();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const creator = sanitizeCreatorForClient(ctx.creator);
  const { siteUrl } = resolveSiteOrigin(req);

  let withdrawals = [];
  let automationLogs = [];
  let rawProducts: Array<{
    _id: unknown;
    title: string;
    slug: string;
    price: number;
    coverImage?: string;
  }> = [];

  if (ctx.isDemo) {
    const db = readDemoDb();
    withdrawals = db.creatorWithdrawals.filter(
      (w) => w.creatorId === creator._id
    );
    automationLogs = db.commentAutomationLogs
      .filter((l) => l.creatorId === creator._id)
      .slice(0, 20);
    rawProducts = db.products.filter((p) => p.published);
  } else {
    await tryConnectDB();
    [withdrawals, automationLogs, rawProducts] = await Promise.all([
      CreatorWithdrawal.find({ creatorId: creator._id })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
      CommentAutomationLog.find({ creatorId: creator._id })
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
      Product.find({ published: true })
        .sort({ featured: -1, createdAt: -1 })
        .select("title slug price coverImage")
        .lean(),
    ]);
  }

  const products = rawProducts.map((p) => {
    const breakdown = getCreatorCommissionBreakdown(p.price || 159, true);
    return {
      _id: String(p._id),
      title: p.title,
      slug: p.slug,
      price: p.price || 159,
      coverImage: p.coverImage || "/images/book-cover.svg",
      commissionPct: 20,
      commissionInr: breakdown.creatorCommissionInr,
    };
  });

  return NextResponse.json({
    creator,
    withdrawals,
    automationLogs,
    products,
    siteUrl,
    oauthReady: {
      meta: Boolean(serverEnv.metaAppId && serverEnv.metaAppSecret),
      google: Boolean(serverEnv.googleClientId && serverEnv.googleClientSecret),
      youtubeApi: Boolean(serverEnv.youtubeApiKey),
    },
    webhookVerifyToken: serverEnv.metaWebhookVerifyToken,
  });
}
