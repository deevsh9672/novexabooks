import { NextResponse } from "next/server";
import { resolveSiteOrigin, serverEnv } from "@/server/lib/env";
import { verifySignedPayload } from "@/server/lib/crypto";
import { linkCreatorSocialProfile } from "@/server/services/creator.service";

export async function GET(req: Request) {
  const { siteUrl } = resolveSiteOrigin(req);
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code") || "";
  const state = searchParams.get("state") || "";

  const verifiedState = verifySignedPayload<{
    creatorId: string;
    provider: string;
  }>(state, serverEnv.appSecret);

  if (!code || !verifiedState || verifiedState.provider !== "google") {
    return NextResponse.redirect(`${siteUrl}/creator-club?oauth=google_error`);
  }

  try {
    const redirectUri = `${siteUrl}/api/creator/oauth/google/callback`;
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: serverEnv.googleClientId,
        client_secret: serverEnv.googleClientSecret,
        redirect_uri: redirectUri,
        grant_type: "authorization_code",
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (!tokenRes.ok) {
      return NextResponse.redirect(`${siteUrl}/creator-club?oauth=google_error`);
    }

    const tokenJson = (await tokenRes.json()) as {
      access_token?: string;
      refresh_token?: string;
    };
    const accessToken = tokenJson.access_token || "";
    if (!accessToken) {
      return NextResponse.redirect(`${siteUrl}/creator-club?oauth=google_error`);
    }

    const channelRes = await fetch(
      "https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&mine=true",
      {
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: AbortSignal.timeout(10000),
      }
    );
    const channelJson = (await channelRes.json()) as {
      items?: Array<{
        id: string;
        snippet?: { title?: string; customUrl?: string };
        statistics?: { subscriberCount?: string };
      }>;
    };

    const channel = channelJson.items?.[0];
    if (channel) {
      const handle =
        channel.snippet?.customUrl || channel.snippet?.title || channel.id;
      await linkCreatorSocialProfile({
        creatorId: verifiedState.creatorId,
        platform: "youtube",
        handle,
        profileUrl: `https://youtube.com/channel/${channel.id}`,
        followersCount: Number(channel.statistics?.subscriberCount || 0),
        oauthPayload: {
          accountId: channel.id,
          accessToken,
          refreshToken: tokenJson.refresh_token,
        },
      });
    }

    return NextResponse.redirect(
      `${siteUrl}/creator-club?oauth=google_connected`
    );
  } catch {
    return NextResponse.redirect(`${siteUrl}/creator-club?oauth=google_error`);
  }
}
