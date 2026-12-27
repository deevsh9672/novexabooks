import { NextResponse } from "next/server";
import { resolveSiteOrigin } from "@/server/lib/env";
import { safeApiError } from "@/server/lib/security";
import { decryptSecret } from "@/server/lib/crypto";
import {
  dispatchCommentAutoReply,
  getVerifiedCreator,
} from "@/server/services/creator.service";

/**
 * Syncs recent YouTube comments via YouTube Data API v3 for the authenticated Creator
 * and posts keyword-matched book links as public replies.
 */
export async function POST(req: Request) {
  const ctx = await getVerifiedCreator();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const yt = ctx.creator.socialAccounts?.youtube;
  const token = yt?.encryptedAccessToken
    ? decryptSecret(yt.encryptedAccessToken)
    : "";

  if (!yt?.connected || !yt.accountId || !token) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Connect your YouTube channel via Google OAuth first to reply automatically to live YouTube comments.",
      },
      { status: 400 }
    );
  }

  const { siteUrl } = resolveSiteOrigin(req);

  try {
    const res = await fetch(
      `https://www.googleapis.com/youtube/v3/commentThreads?part=snippet&allThreadsRelatedToChannelId=${encodeURIComponent(
        yt.accountId
      )}&maxResults=15`,
      {
        headers: { Authorization: `Bearer ${token}` },
        signal: AbortSignal.timeout(8000),
      }
    );

    if (!res.ok) {
      return NextResponse.json(
        { ok: false, error: `YouTube API returned ${res.status}` },
        { status: 502 }
      );
    }

    const data = (await res.json()) as {
      items?: Array<{
        id: string;
        snippet?: {
          topLevelComment?: {
            id: string;
            snippet?: {
              authorDisplayName?: string;
              textDisplay?: string;
            };
          };
        };
      }>;
    };

    let repliedCount = 0;
    for (const thread of data.items || []) {
      const top = thread.snippet?.topLevelComment;
      const text = top?.snippet?.textDisplay || "";
      const author = top?.snippet?.authorDisplayName || "YouTube Viewer";
      if (!top?.id || !text) continue;

      const out = await dispatchCommentAutoReply({
        creatorId: String(ctx.creator._id),
        platform: "youtube",
        commentId: top.id,
        commenterHandle: author,
        commentText: text,
        siteUrl,
      });
      if (out.ok && !out.skipped) repliedCount += 1;
    }

    return NextResponse.json({ ok: true, repliedCount });
  } catch (err) {
    return NextResponse.json(
      {
        ok: false,
        error: safeApiError(err, "Failed to sync YouTube comments"),
      },
      { status: 500 }
    );
  }
}
