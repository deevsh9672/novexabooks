import { NextResponse } from "next/server";
import { decryptSecret } from "@/server/lib/crypto";
import { getVerifiedCreator } from "@/server/services/creator.service";

export interface InstagramMediaItem {
  id: string;
  caption?: string;
  media_type?: string;
  media_url?: string;
  thumbnail_url?: string;
  permalink?: string;
  timestamp?: string;
}

/**
 * Fetches the creator's latest Instagram Reels / Posts via Meta Graph API
 * when Official Meta OAuth is connected, or cleanly reports keyless mode.
 */
export async function GET() {
  const ctx = await getVerifiedCreator();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const ig = ctx.creator.socialAccounts?.instagram;
  const encrypted = ig?.encryptedAccessToken;
  const accountId = ig?.accountId;

  if (!encrypted || !accountId) {
    return NextResponse.json({
      ok: true,
      oauthConnected: false,
      items: [] as InstagramMediaItem[],
    });
  }

  try {
    const token = decryptSecret(encrypted);
    const url = `https://graph.facebook.com/v21.0/${encodeURIComponent(
      accountId
    )}/media?fields=id,caption,media_type,media_url,thumbnail_url,permalink,timestamp&limit=12&access_token=${encodeURIComponent(
      token
    )}`;
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) {
      return NextResponse.json({
        ok: true,
        oauthConnected: true,
        items: [] as InstagramMediaItem[],
        warning: "Could not refresh Instagram Reels list right now.",
      });
    }
    const json = (await res.json()) as { data?: InstagramMediaItem[] };
    return NextResponse.json({
      ok: true,
      oauthConnected: true,
      items: Array.isArray(json.data) ? json.data : [],
    });
  } catch {
    return NextResponse.json({
      ok: true,
      oauthConnected: true,
      items: [] as InstagramMediaItem[],
    });
  }
}
