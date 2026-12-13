import { NextResponse } from "next/server";
import { getVerifiedReaderContext } from "@/server/services/auth.service";
import { signPayload } from "@/server/lib/crypto";
import { resolveVideoPlayback } from "@/server/services/cloudinary.service";
import { tryConnectDB } from "@/server/lib/db";
import { readDemoDb } from "@/server/lib/demo-store";
import { serverEnv } from "@/server/lib/env";
import { SiteSetting } from "@/server/models";

export async function GET() {
  const ctx = await getVerifiedReaderContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized reader session" }, { status: 401 });
  }

  const streamToken = signPayload(
    {
      grantId: String(ctx.grant._id),
      sessionId: ctx.sessionId,
      productId: String(ctx.product._id),
    },
    serverEnv.readerSigningSecret,
    serverEnv.readerTokenTtlSeconds
  );

  let enableStartWorkingModule = false;
  if (ctx.isDemo) {
    enableStartWorkingModule = Boolean(
      readDemoDb().settings.enableStartWorkingModule
    );
  } else {
    await tryConnectDB();
    const settings = await SiteSetting.findOne({ key: "default" }).lean();
    enableStartWorkingModule = Boolean(settings?.enableStartWorkingModule);
  }

  const bonusVideos = (ctx.product.bonusVideoIds || [])
    .filter(Boolean)
    .map((videoRef, idx) => {
      const playback = resolveVideoPlayback(videoRef, 1800);
      return {
        index: idx + 1,
        videoId: videoRef,
        kind: playback?.kind || "iframe",
        embedUrl: playback?.url || "",
        signed: Boolean(playback?.signed),
        provider: playback?.provider || "cloudinary",
      };
    })
    .filter((v) => Boolean(v.embedUrl));

  const mode = ctx.product.pagesPrefix ? "images" : "pdf";

  return NextResponse.json({
    productTitle: ctx.product.title,
    productSubtitle: ctx.product.subtitle,
    orderNumber: ctx.order.orderNumber,
    watermarkText: `${ctx.user.email} - Order #${ctx.order.orderNumber}`,
    totalPages: ctx.product.totalPages || 1,
    lastPage: ctx.grant.lastPage || 1,
    mode,
    streamToken,
    tokenTtlSeconds: serverEnv.readerTokenTtlSeconds,
    activeSessionsCount: ctx.grant.activeSessions.length,
    maxDevices: ctx.grant.maxDevices,
    bonusVideos,
    enableStartWorkingModule,
  });
}
