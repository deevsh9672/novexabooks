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

  if (!serverEnv.googleClientId || !serverEnv.googleClientSecret) {
    return NextResponse.redirect(
      `${siteUrl}/creator-club?oauth=google_setup_required`
    );
  }

  const state = signPayload(
    { creatorId: String(ctx.creator._id), provider: "google" },
    serverEnv.appSecret,
    600
  );
  const redirectUri = `${siteUrl}/api/creator/oauth/google/callback`;
  const scope = [
    "https://www.googleapis.com/auth/youtube.readonly",
    "https://www.googleapis.com/auth/youtube.force-ssl",
  ].join(" ");

  const authUrl = `https://accounts.google.com/o/oauth2/v2/auth?client_id=${encodeURIComponent(
    serverEnv.googleClientId
  )}&redirect_uri=${encodeURIComponent(
    redirectUri
  )}&response_type=code&access_type=offline&prompt=consent&scope=${encodeURIComponent(
    scope
  )}&state=${encodeURIComponent(state)}`;

  return NextResponse.redirect(authUrl);
}
