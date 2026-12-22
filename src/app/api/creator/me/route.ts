import { NextResponse } from "next/server";
import { resolveSiteOrigin, serverEnv } from "@/server/lib/env";
import { readDemoDb } from "@/server/lib/demo-store";
import { CommentAutomationLog, CreatorWithdrawal } from "@/server/models";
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

  if (ctx.isDemo) {
    const db = readDemoDb();
    withdrawals = db.creatorWithdrawals.filter(
      (w) => w.creatorId === creator._id
    );
    automationLogs = db.commentAutomationLogs
      .filter((l) => l.creatorId === creator._id)
      .slice(0, 20);
  } else {
    [withdrawals, automationLogs] = await Promise.all([
      CreatorWithdrawal.find({ creatorId: creator._id })
        .sort({ createdAt: -1 })
        .limit(50)
        .lean(),
      CommentAutomationLog.find({ creatorId: creator._id })
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
    ]);
  }

  return NextResponse.json({
    creator,
    withdrawals,
    automationLogs,
    siteUrl,
    oauthReady: {
      meta: Boolean(serverEnv.metaAppId && serverEnv.metaAppSecret),
      google: Boolean(serverEnv.googleClientId && serverEnv.googleClientSecret),
      youtubeApi: Boolean(serverEnv.youtubeApiKey),
    },
    webhookVerifyToken: serverEnv.metaWebhookVerifyToken,
  });
}
