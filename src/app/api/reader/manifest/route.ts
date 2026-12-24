import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getVerifiedReaderContext } from "@/server/services/auth.service";
import { signPayload } from "@/server/lib/crypto";
import { resolveVideoPlayback } from "@/server/services/cloudinary.service";
import { getPublicSiteData } from "@/server/services/settings.service";
import { tryConnectDB } from "@/server/lib/db";
import { readDemoDb } from "@/server/lib/demo-store";
import { serverEnv } from "@/server/lib/env";
import { AgentLead, SiteSetting } from "@/server/models";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const wantsPreview = searchParams.get("preview") === "1";

  const ctx = await getVerifiedReaderContext();

  if (!ctx) {
    if (!wantsPreview) {
      return NextResponse.json(
        { error: "Unauthorized reader session" },
        { status: 401 }
      );
    }

    const publicData = await getPublicSiteData();
    const product = publicData.featuredProduct;
    const isBuiltInInteractive =
      !product?.slug ||
      product.slug === "the-novexabooks-playbook";
    const totalPages = isBuiltInInteractive ? 16 : product?.totalPages || 16;
    const freePreviewPages = product?.freePreviewPages || 3;

    const streamToken = signPayload(
      {
        preview: true,
        freePreviewPages,
        productId: String(product?._id || "preview"),
      },
      serverEnv.readerSigningSecret,
      serverEnv.readerTokenTtlSeconds
    );

    return NextResponse.json({
      isPreview: true,
      freePreviewPages,
      productTitle: product?.title || "The Novexabooks Playbook",
      productSubtitle: product?.subtitle || "Free 3-Page Preview",
      orderNumber: "PREVIEW",
      watermarkText: "NOVEXABOOKS.COM • FREE 3-PAGE PREVIEW",
      totalPages,
      lastPage: 1,
      mode: isBuiltInInteractive ? "book" : "pdf",
      streamToken,
      tokenTtlSeconds: serverEnv.readerTokenTtlSeconds,
      activeSessionsCount: 1,
      maxDevices: 3,
      bonusVideos: [],
      enableStartWorkingModule: false,
      hasPassword: false,
      userEmail: "",
      priceInr: product?.price || 159,
    });
  }

  const streamToken = signPayload(
    {
      preview: false,
      grantId: String(ctx.grant._id),
      sessionId: ctx.sessionId,
      productId: String(ctx.product._id),
    },
    serverEnv.readerSigningSecret,
    serverEnv.readerTokenTtlSeconds
  );

  let enableStartWorkingModule = false;
  let agentFormSubmitted = false;
  const cookieStore = await cookies();
  if (cookieStore.get("novexabooks_agent_submitted")?.value === "1") {
    agentFormSubmitted = true;
  }

  const uid = String(ctx.user._id);
  const uEmail = ctx.user.email.toLowerCase();
  const uPhoneTail = (ctx.user.phone || "").replace(/\D/g, "").slice(-10);

  if (ctx.isDemo) {
    const db = readDemoDb();
    enableStartWorkingModule = Boolean(db.settings.enableStartWorkingModule);
    if (!agentFormSubmitted) {
      agentFormSubmitted = db.agentLeads.some(
        (l) =>
          (l.userId && l.userId === uid) ||
          (l.userEmail && l.userEmail.toLowerCase() === uEmail) ||
          (uPhoneTail && l.phone.replace(/\D/g, "").slice(-10) === uPhoneTail)
      );
    }
  } else {
    await tryConnectDB();
    const settings = await SiteSetting.findOne({ key: "default" }).lean();
    enableStartWorkingModule = Boolean(settings?.enableStartWorkingModule);
    if (!agentFormSubmitted) {
      const orFilters: Record<string, unknown>[] = [
        { userId: uid },
        { userEmail: uEmail },
      ];
      if (uPhoneTail) {
        orFilters.push({ phone: { $regex: `${uPhoneTail}$` } });
      }
      const existingLead = await AgentLead.findOne({ $or: orFilters }).lean();
      agentFormSubmitted = Boolean(existingLead);
    }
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

  const isBuiltInInteractive =
    !ctx.product.pagesPrefix &&
    (ctx.product.slug === "the-novexabooks-playbook" ||
      !ctx.product.fileKey ||
      ctx.product.fileKey.includes("novexabooks-master-edition") ||
      ctx.product.fileKey.includes("network-business-16p"));

  const mode = ctx.product.pagesPrefix
    ? "images"
    : isBuiltInInteractive
      ? "book"
      : "pdf";

  return NextResponse.json({
    isPreview: false,
    freePreviewPages: ctx.product.freePreviewPages || 3,
    productTitle: ctx.product.title,
    productSubtitle: ctx.product.subtitle,
    orderNumber: ctx.order.orderNumber,
    watermarkText: `${ctx.user.email} - Order #${ctx.order.orderNumber}`,
    totalPages: isBuiltInInteractive ? 16 : ctx.product.totalPages || 16,
    lastPage: ctx.grant.lastPage || 1,
    mode,
    streamToken,
    tokenTtlSeconds: serverEnv.readerTokenTtlSeconds,
    activeSessionsCount: ctx.grant.activeSessions.length,
    maxDevices: ctx.grant.maxDevices,
    bonusVideos,
    enableStartWorkingModule,
    agentFormSubmitted,
    hasPassword: Boolean(ctx.user.passwordHash),
    userEmail: ctx.user.email,
    priceInr: ctx.product.price || 159,
  });
}
