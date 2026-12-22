import { NextResponse } from "next/server";
import { resolveSiteOrigin, serverEnv } from "@/server/lib/env";
import { verifySignedPayload } from "@/server/lib/crypto";
import { linkCreatorSocialProfile } from "@/server/services/creator.service";

export async function GET(req: Request) {
  const { siteUrl } = resolveSiteOrigin(req);
  const { searchParams } = new URL(req.url);
  const code = searchParams.get("code") || "";
  const state = searchParams.get("state") || "";

  const verifiedState = verifySignedPayload<{ creatorId: string; provider: string }>(
    state,
    serverEnv.appSecret
  );
  if (!code || !verifiedState || verifiedState.provider !== "meta") {
    return NextResponse.redirect(`${siteUrl}/creator-club?oauth=meta_error`);
  }

  try {
    const redirectUri = `${siteUrl}/api/creator/oauth/meta/callback`;
    const tokenRes = await fetch(
      `https://graph.facebook.com/v21.0/oauth/access_token?client_id=${encodeURIComponent(
        serverEnv.metaAppId
      )}&redirect_uri=${encodeURIComponent(
        redirectUri
      )}&client_secret=${encodeURIComponent(
        serverEnv.metaAppSecret
      )}&code=${encodeURIComponent(code)}`,
      { signal: AbortSignal.timeout(10000) }
    );

    if (!tokenRes.ok) {
      return NextResponse.redirect(`${siteUrl}/creator-club?oauth=meta_error`);
    }

    const tokenJson = (await tokenRes.json()) as { access_token?: string };
    const userToken = tokenJson.access_token || "";
    if (!userToken) {
      return NextResponse.redirect(`${siteUrl}/creator-club?oauth=meta_error`);
    }

    // Fetch managed Facebook Pages & connected Instagram Business / Creator Accounts
    const pagesRes = await fetch(
      `https://graph.facebook.com/v21.0/me/accounts?fields=id,name,access_token,followers_count,fan_count,link,instagram_business_account{id,username,followers_count}&access_token=${encodeURIComponent(
        userToken
      )}`,
      { signal: AbortSignal.timeout(10000) }
    );
    const pagesJson = (await pagesRes.json()) as {
      data?: Array<{
        id: string;
        name: string;
        access_token?: string;
        followers_count?: number;
        fan_count?: number;
        link?: string;
        instagram_business_account?: {
          id: string;
          username?: string;
          followers_count?: number;
        };
      }>;
    };

    const primaryPage = pagesJson.data?.[0];
    if (primaryPage) {
      const fbCount = Number(
        primaryPage.followers_count ?? primaryPage.fan_count ?? 0
      );
      await linkCreatorSocialProfile({
        creatorId: verifiedState.creatorId,
        platform: "facebook",
        handle: primaryPage.name,
        profileUrl:
          primaryPage.link || `https://facebook.com/${primaryPage.id}`,
        followersCount: fbCount,
        oauthPayload: {
          accountId: primaryPage.id,
          accessToken: primaryPage.access_token || userToken,
        },
      });

      const ig = primaryPage.instagram_business_account;
      if (ig?.id) {
        const igUsername = ig.username || primaryPage.name;
        await linkCreatorSocialProfile({
          creatorId: verifiedState.creatorId,
          platform: "instagram",
          handle: `@${igUsername.replace(/^@/, "")}`,
          profileUrl: `https://instagram.com/${igUsername.replace(/^@/, "")}`,
          followersCount: Number(ig.followers_count || 0),
          oauthPayload: {
            accountId: ig.id,
            accessToken: primaryPage.access_token || userToken,
          },
        });
      }
    }

    return NextResponse.redirect(`${siteUrl}/creator-club?oauth=meta_connected`);
  } catch {
    return NextResponse.redirect(`${siteUrl}/creator-club?oauth=meta_error`);
  }
}
