import crypto from "crypto";
import { NextResponse } from "next/server";
import { resolveSiteOrigin, serverEnv } from "@/server/lib/env";
import { sha256, timingSafeEqualHex } from "@/server/lib/crypto";
import { checkRateLimit, getClientIp } from "@/server/lib/rate-limit";
import { tryConnectDB } from "@/server/lib/db";
import { readDemoDb } from "@/server/lib/demo-store";
import { Creator } from "@/server/models";
import { dispatchCommentAutoReply } from "@/server/services/creator.service";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token") || "";
  const challenge = searchParams.get("hub.challenge") || "";
  const expectedToken = serverEnv.metaWebhookVerifyToken;

  if (
    mode === "subscribe" &&
    expectedToken &&
    token &&
    timingSafeEqualHex(sha256(token), sha256(expectedToken))
  ) {
    return new NextResponse(challenge, { status: 200 });
  }
  return NextResponse.json({ error: "Verification failed" }, { status: 403 });
}

interface MetaWebhookEntry {
  id?: string;
  changes?: Array<{
    field?: string;
    value?: {
      id?: string;
      comment_id?: string;
      text?: string;
      message?: string;
      from?: { id?: string; username?: string; name?: string };
      item?: string;
    };
  }>;
}

export async function POST(req: Request) {
  const rl = checkRateLimit(`meta-webhook:${getClientIp(req)}`, 120, 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Rate limited" }, { status: 429 });
  }

  if (!serverEnv.metaAppSecret) {
    return NextResponse.json(
      { error: "Meta webhook secret is not configured" },
      { status: 403 }
    );
  }

  const rawBody = await req.text();
  const sigHeader = req.headers.get("x-hub-signature-256") || "";
  const providedHex = sigHeader.replace(/^sha256=/i, "").trim().toLowerCase();
  const expectedHex = crypto
    .createHmac("sha256", serverEnv.metaAppSecret)
    .update(rawBody, "utf8")
    .digest("hex");

  if (!providedHex || !timingSafeEqualHex(providedHex, expectedHex)) {
    return NextResponse.json({ error: "Invalid Meta signature" }, { status: 401 });
  }

  let body: { object?: string; entry?: MetaWebhookEntry[] };
  try {
    body = JSON.parse(rawBody) as { object?: string; entry?: MetaWebhookEntry[] };
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const { siteUrl } = resolveSiteOrigin(req);
  const isInstagram = body.object === "instagram";
  const platform = isInstagram ? "instagram" : "facebook";
  const conn = await tryConnectDB();
  let processed = 0;

  for (const entry of body.entry || []) {
    const accountId = entry.id || "";
    for (const change of entry.changes || []) {
      const val = change.value;
      const commentText = val?.text || val?.message || "";
      const commentId = val?.id || val?.comment_id;
      const commenterHandle =
        val?.from?.username || val?.from?.name || val?.from?.id || "commenter";
      if (!commentText) continue;

      let creatorId = "";
      if (!conn) {
        const db = readDemoDb();
        const found = db.creators.find(
          (c) =>
            c.socialAccounts[platform].accountId === accountId ||
            c.socialAccounts[platform].connected
        );
        if (found) creatorId = found._id;
      } else {
        const fieldPath = `socialAccounts.${platform}.accountId`;
        const found = await Creator.findOne({ [fieldPath]: accountId }).lean();
        if (found) creatorId = String(found._id);
      }

      if (creatorId) {
        await dispatchCommentAutoReply({
          creatorId,
          platform,
          commentId,
          commenterHandle,
          commentText,
          siteUrl,
        });
        processed += 1;
      }
    }
  }

  return NextResponse.json({ ok: true, processed });
}
