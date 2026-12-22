import { NextResponse } from "next/server";
import { resolveSiteOrigin } from "@/server/lib/env";
import { tryConnectDB } from "@/server/lib/db";
import { readDemoDb, writeDemoDb } from "@/server/lib/demo-store";
import { Creator, type SocialPlatform } from "@/server/models";
import { creatorCommentSettingsSchema } from "@/server/lib/validation";
import {
  dispatchCommentAutoReply,
  getVerifiedCreator,
  sanitizeCreatorForClient,
} from "@/server/services/creator.service";

export async function POST(req: Request) {
  const ctx = await getVerifiedCreator();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = creatorCommentSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid comment settings" },
      { status: 400 }
    );
  }

  const conn = await tryConnectDB();
  if (!conn) {
    const db = readDemoDb();
    const creator = db.creators.find((c) => c._id === String(ctx.creator._id));
    if (!creator) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
    creator.commentSettings = parsed.data;
    writeDemoDb(db);
    return NextResponse.json({
      ok: true,
      creator: sanitizeCreatorForClient(creator),
    });
  }

  const updated = await Creator.findByIdAndUpdate(
    ctx.creator._id,
    { $set: { commentSettings: parsed.data } },
    { new: true }
  );
  if (!updated) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({
    ok: true,
    creator: sanitizeCreatorForClient(updated),
  });
}

// Test trigger handler for creator dashboard live automation verification
export async function PUT(req: Request) {
  const ctx = await getVerifiedCreator();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await req.json()) as {
    platform?: SocialPlatform;
    commentText?: string;
    commenterHandle?: string;
  };
  const platform: SocialPlatform =
    body.platform && ["instagram", "facebook", "youtube"].includes(body.platform)
      ? body.platform
      : "instagram";

  const { siteUrl } = resolveSiteOrigin(req);
  const result = await dispatchCommentAutoReply({
    creatorId: String(ctx.creator._id),
    platform,
    commenterHandle: (body.commenterHandle || "@demo_follower").slice(0, 60),
    commentText: (body.commentText || "LINK").slice(0, 300),
    siteUrl,
  });

  return NextResponse.json(result);
}
