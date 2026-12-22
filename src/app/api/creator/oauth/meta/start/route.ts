import { NextResponse } from "next/server";
import { resolveSiteOrigin, serverEnv } from "@/server/lib/env";
import { signPayload } from "@/server/lib/crypto";
import { getVerifiedCreator } from "@/server/services/creator.service";

export async function GET(req: Request) {
  const ctx = await getVerifiedCreator();
  const { siteUrl } = resolveSiteOrigin(req);

  if (!ctx) {
    return NextResponse.redirect(`${siteUrl}/creator-club`);
  }

  if (!serverEnv.metaAppId || !serverEnv.metaAppSecret) {
    return NextResponse.redirect(
      `${siteUrl}/creator-club?oauth=meta_setup_required`
    );
  }

  const state = signPayload(
    { creatorId: String(ctx.creator._id), provider: "meta" },
    serverEnv.appSecret,
    600
  );
  const redirectUri = `${siteUrl}/api/creator/oauth/meta/callback`;
  const scope = [
    "pages_show_list",
    "pages_read_engagement",
    "pages_manage_metadata",
    "pages_messaging",
    "instagram_basic",
    "instagram_manage_comments",
    "instagram_manage_messages",
  ].join(",");

  const authUrl = `https://www.facebook.com/v21.0/dialog/oauth?client_id=${encodeURIComponent(
    serverEnv.metaAppId
  )}&redirect_uri=${encodeURIComponent(
    redirectUri
  )}&state=${encodeURIComponent(state)}&scope=${encodeURIComponent(scope)}`;

  return NextResponse.redirect(authUrl);
}
