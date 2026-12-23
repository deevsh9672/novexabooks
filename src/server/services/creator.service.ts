import crypto from "crypto";
import { cookies } from "next/headers";
import { tryConnectDB } from "../lib/db";
import {
  newDemoId,
  readDemoDb,
  writeDemoDb,
  type DemoCreator,
  type DemoSocialAccount,
} from "../lib/demo-store";
import { serverEnv } from "../lib/env";
import {
  decryptSecret,
  encryptSecret,
  signPayload,
  verifySignedPayload,
} from "../lib/crypto";
import { hashPassword, verifyPassword } from "../lib/password";
import {
  CommentAutomationLog,
  Creator,
  CreatorWithdrawal,
  type ICreator,
  type SocialPlatform,
} from "../models";
import { round2 } from "@/lib/pricing";

export const CREATOR_COOKIE_NAME = "novexa_creator_session";
export const ATTRIBUTION_COOKIE_NAME = "novexa_ref";

export const ELIGIBILITY_THRESHOLDS: Record<SocialPlatform, number> = {
  instagram: 50,
  facebook: 50,
  youtube: 10,
};

interface CreatorSessionPayload {
  creatorId: string;
  creatorSlug: string;
  [key: string]: unknown;
}

export function createCreatorSessionToken(
  creatorId: string,
  creatorSlug: string
): string {
  return signPayload<CreatorSessionPayload>(
    { creatorId, creatorSlug },
    serverEnv.appSecret,
    60 * 60 * 24 * 30
  );
}

export function verifyCreatorSessionToken(
  token: string
): CreatorSessionPayload | null {
  const verified = verifySignedPayload<CreatorSessionPayload>(
    token,
    serverEnv.appSecret
  );
  if (!verified?.creatorId) return null;
  return verified;
}

export function sanitizeCreatorForClient(
  c: ICreator | DemoCreator | Record<string, unknown>
) {
  const obj =
    typeof (c as { toObject?: () => Record<string, unknown> }).toObject ===
    "function"
      ? (c as { toObject: () => Record<string, unknown> }).toObject()
      : (c as Record<string, unknown>);

  const stripSocial = (acc?: Partial<DemoSocialAccount>) => ({
    connected: Boolean(acc?.connected),
    handle: acc?.handle || "",
    profileUrl: acc?.profileUrl || "",
    accountId: acc?.accountId || "",
    followersCount: Number(acc?.followersCount || 0),
    verifiedBy: acc?.verifiedBy || "none",
    eligible: Boolean(acc?.eligible),
    hasOAuthToken: Boolean(acc?.encryptedAccessToken),
    connectedAt: acc?.connectedAt || null,
  });

  const social = (obj.socialAccounts || {}) as Record<
    string,
    Partial<DemoSocialAccount>
  >;

  return {
    _id: String(obj._id),
    name: String(obj.name || ""),
    phone: String(obj.phone || ""),
    email: String(obj.email || ""),
    creatorSlug: String(obj.creatorSlug || ""),
    status: (obj.status as "active" | "blocked") || "active",
    eligibilityStatus:
      (obj.eligibilityStatus as "pending" | "eligible" | "not_eligible") ||
      "pending",
    adminNote: obj.adminNote ? String(obj.adminNote) : undefined,
    socialAccounts: {
      instagram: stripSocial(social.instagram),
      facebook: stripSocial(social.facebook),
      youtube: stripSocial(social.youtube),
    },
    commentSettings: {
      keywords: (obj.commentSettings as { keywords?: string[] } | undefined)?.keywords || [
        "LINK",
        "BUY",
        "BOOK",
      ],
      dmMessageTemplate:
        (obj.commentSettings as { dmMessageTemplate?: string } | undefined)
          ?.dmMessageTemplate ||
        "Namaste! Here is your exclusive link to read & unlock the digital book (₹159): {{link}}",
      youtubeReplyTemplate:
        (obj.commentSettings as { youtubeReplyTemplate?: string } | undefined)
          ?.youtubeReplyTemplate ||
        "Namaste! Read 3 free pages & unlock the full digital book here: {{link}}",
      defaultCommentReply:
        (obj.commentSettings as { defaultCommentReply?: string } | undefined)
          ?.defaultCommentReply || "Link sent to your DM! Check your inbox 📩",
      selectedReelId:
        (obj.commentSettings as { selectedReelId?: string } | undefined)
          ?.selectedReelId || "",
      selectedReelUrl:
        (obj.commentSettings as { selectedReelUrl?: string } | undefined)
          ?.selectedReelUrl || "",
      selectedProductId:
        (obj.commentSettings as { selectedProductId?: string } | undefined)
          ?.selectedProductId || "",
      instagramEnabled:
        (obj.commentSettings as { instagramEnabled?: boolean } | undefined)
          ?.instagramEnabled ?? true,
      facebookEnabled:
        (obj.commentSettings as { facebookEnabled?: boolean } | undefined)
          ?.facebookEnabled ?? true,
      youtubeEnabled:
        (obj.commentSettings as { youtubeEnabled?: boolean } | undefined)
          ?.youtubeEnabled ?? true,
    },
    payoutDetails: obj.payoutDetails || { method: "upi" },
    stats: obj.stats || {
      totalClicks: 0,
      totalSalesCount: 0,
      instagramSales: 0,
      facebookSales: 0,
      youtubeSales: 0,
      directSales: 0,
      totalEarningsInr: 0,
      pendingCommissionInr: 0,
      availableBalanceInr: 0,
      pendingWithdrawalInr: 0,
      completedPayoutInr: 0,
    },
    createdAt: obj.createdAt,
  };
}

export function evaluateSocialEligibility(
  socialAccounts: Record<SocialPlatform, Partial<DemoSocialAccount>>
): "eligible" | "not_eligible" | "pending" {
  let hasEligible = false;
  let hasConnectedNotEligible = false;

  for (const plat of ["instagram", "facebook", "youtube"] as SocialPlatform[]) {
    const acc = socialAccounts[plat];
    if (!acc || !acc.connected) continue;
    const minReq = ELIGIBILITY_THRESHOLDS[plat];
    const meetsThreshold = Number(acc.followersCount || 0) >= minReq;

    // Respect explicit Admin rejection override if Admin manually rejected this channel
    if (acc.verifiedBy === "admin" && acc.eligible === false) {
      acc.eligible = false;
      hasConnectedNotEligible = true;
      continue;
    }

    // Automatic instant eligibility: >= threshold immediately unlocks Affiliate & Auto-DM
    if (meetsThreshold) {
      acc.eligible = true;
      hasEligible = true;
    } else {
      acc.eligible = false;
      hasConnectedNotEligible = true;
    }
  }

  if (hasEligible) return "eligible";
  if (hasConnectedNotEligible) return "not_eligible";
  return "pending";
}

function generateSlugBase(name: string): string {
  const cleaned = name
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 14);
  const rand = crypto.randomInt(100, 999);
  return `${cleaned || "creator"}${rand}`;
}

export async function getVerifiedCreator() {
  const cookieStore = await cookies();
  const raw = cookieStore.get(CREATOR_COOKIE_NAME)?.value;
  if (!raw) return null;
  const payload = verifyCreatorSessionToken(raw);
  if (!payload) return null;

  const conn = await tryConnectDB();
  if (!conn) {
    const db = readDemoDb();
    const creator = db.creators.find((c) => c._id === payload.creatorId);
    if (!creator) return null;
    return { isDemo: true as const, creator };
  }

  const creator = await Creator.findById(payload.creatorId);
  if (!creator) return null;
  return { isDemo: false as const, creator };
}

export async function registerCreator(input: {
  name: string;
  phone: string;
  email: string;
  password: string;
}) {
  const emailLower = input.email.trim().toLowerCase();
  const passwordHash = hashPassword(input.password);
  const conn = await tryConnectDB();

  if (!conn) {
    const db = readDemoDb();
    if (db.creators.some((c) => c.email === emailLower)) {
      throw new Error("EMAIL_EXISTS");
    }
    let slug = generateSlugBase(input.name);
    while (db.creators.some((c) => c.creatorSlug === slug)) {
      slug = generateSlugBase(input.name);
    }

    const creator: DemoCreator = {
      _id: newDemoId(),
      name: input.name.trim(),
      phone: input.phone.trim(),
      email: emailLower,
      passwordHash,
      creatorSlug: slug,
      status: "active",
      eligibilityStatus: "pending",
      socialAccounts: {
        instagram: { connected: false, followersCount: 0, verifiedBy: "none", eligible: false },
        facebook: { connected: false, followersCount: 0, verifiedBy: "none", eligible: false },
        youtube: { connected: false, followersCount: 0, verifiedBy: "none", eligible: false },
      },
      commentSettings: {
        keywords: ["LINK", "BUY", "BOOK"],
        dmMessageTemplate:
          "Namaste! Here is your exclusive link to read & unlock the digital book (₹159): {{link}}",
        youtubeReplyTemplate:
          "Namaste! Read 3 free pages & unlock the full digital book here: {{link}}",
        instagramEnabled: true,
        facebookEnabled: true,
        youtubeEnabled: true,
      },
      payoutDetails: { method: "upi" },
      stats: {
        totalClicks: 0,
        totalSalesCount: 0,
        instagramSales: 0,
        facebookSales: 0,
        youtubeSales: 0,
        directSales: 0,
        totalEarningsInr: 0,
        pendingCommissionInr: 0,
        availableBalanceInr: 0,
        pendingWithdrawalInr: 0,
        completedPayoutInr: 0,
      },
      createdAt: new Date().toISOString(),
    };

    db.creators.unshift(creator);
    writeDemoDb(db);
    return sanitizeCreatorForClient(creator);
  }

  const existing = await Creator.findOne({ email: emailLower }).lean();
  if (existing) throw new Error("EMAIL_EXISTS");

  let slug = generateSlugBase(input.name);
  while (await Creator.exists({ creatorSlug: slug })) {
    slug = generateSlugBase(input.name);
  }

  const creator = await Creator.create({
    name: input.name.trim(),
    phone: input.phone.trim(),
    email: emailLower,
    passwordHash,
    creatorSlug: slug,
    status: "active",
    eligibilityStatus: "pending",
  });
  return sanitizeCreatorForClient(creator);
}

export async function loginCreator(email: string, password: string) {
  const emailLower = email.trim().toLowerCase();
  const conn = await tryConnectDB();

  if (!conn) {
    const db = readDemoDb();
    const creator = db.creators.find((c) => c.email === emailLower);
    if (!creator || !verifyPassword(password, creator.passwordHash)) {
      throw new Error("INVALID_CREDENTIALS");
    }
    if (creator.status === "blocked") {
      throw new Error("ACCOUNT_BLOCKED");
    }
    return sanitizeCreatorForClient(creator);
  }

  const creator = await Creator.findOne({ email: emailLower });
  if (!creator || !verifyPassword(password, creator.passwordHash)) {
    throw new Error("INVALID_CREDENTIALS");
  }
  if (creator.status === "blocked") {
    throw new Error("ACCOUNT_BLOCKED");
  }
  return sanitizeCreatorForClient(creator);
}

export async function createCreatorPasswordResetToken(email: string): Promise<{
  token: string;
  email: string;
  name: string;
} | null> {
  const emailLower = email.trim().toLowerCase();
  const conn = await tryConnectDB();

  if (!conn) {
    const db = readDemoDb();
    const creator = db.creators.find((c) => c.email === emailLower);
    if (!creator || creator.status === "blocked") return null;
    const token = signPayload(
      { purpose: "creator_pwd_reset", creatorId: creator._id, email: creator.email },
      serverEnv.appSecret,
      1800
    );
    return { token, email: creator.email, name: creator.name };
  }

  const creator = await Creator.findOne({ email: emailLower }).lean();
  if (!creator || creator.status === "blocked") return null;
  const token = signPayload(
    {
      purpose: "creator_pwd_reset",
      creatorId: String(creator._id),
      email: creator.email,
    },
    serverEnv.appSecret,
    1800
  );
  return { token, email: creator.email, name: creator.name };
}

export async function resetCreatorPasswordWithToken(
  token: string,
  newPassword: string
): Promise<{ email: string; name: string }> {
  const payload = verifySignedPayload<{
    purpose?: string;
    creatorId?: string;
    email?: string;
  }>(token, serverEnv.appSecret);

  if (
    !payload ||
    payload.purpose !== "creator_pwd_reset" ||
    !payload.creatorId ||
    !payload.email
  ) {
    throw new Error("INVALID_OR_EXPIRED_TOKEN");
  }

  const pwdHash = hashPassword(newPassword);
  const conn = await tryConnectDB();
  if (!conn) {
    const db = readDemoDb();
    const creator = db.creators.find(
      (c) => c._id === payload.creatorId && c.email === payload.email
    );
    if (!creator) throw new Error("INVALID_OR_EXPIRED_TOKEN");
    creator.passwordHash = pwdHash;
    writeDemoDb(db);
    return { email: creator.email, name: creator.name };
  }

  const creator = await Creator.findOne({
    _id: payload.creatorId,
    email: payload.email,
  });
  if (!creator) throw new Error("INVALID_OR_EXPIRED_TOKEN");
  creator.passwordHash = pwdHash;
  await creator.save();
  return { email: creator.email, name: creator.name };
}

export async function changeCreatorPassword(
  creatorId: string,
  currentPassword: string,
  newPassword: string
): Promise<{ email: string; name: string }> {
  const newHash = hashPassword(newPassword);
  const conn = await tryConnectDB();

  if (!conn) {
    const db = readDemoDb();
    const creator = db.creators.find((c) => c._id === creatorId);
    if (!creator) throw new Error("CREATOR_NOT_FOUND");
    if (!verifyPassword(currentPassword, creator.passwordHash)) {
      throw new Error("INVALID_CURRENT_PASSWORD");
    }
    creator.passwordHash = newHash;
    writeDemoDb(db);
    return { email: creator.email, name: creator.name };
  }

  const creator = await Creator.findById(creatorId);
  if (!creator) throw new Error("CREATOR_NOT_FOUND");
  if (!verifyPassword(currentPassword, creator.passwordHash)) {
    throw new Error("INVALID_CURRENT_PASSWORD");
  }
  creator.passwordHash = newHash;
  await creator.save();
  return { email: creator.email, name: creator.name };
}

export function parseYouTubeSubscriberText(raw?: string): number | null {
  if (!raw) return null;
  const cleaned = raw.replace(/,/g, "").trim();
  const m = cleaned.match(/(\d+(?:\.\d+)?)\s*([KMB])?/i);
  if (!m) return null;
  const base = Number(m[1]);
  if (!Number.isFinite(base)) return null;
  const suffix = (m[2] || "").toUpperCase();
  if (suffix === "K") return Math.round(base * 1_000);
  if (suffix === "M") return Math.round(base * 1_000_000);
  if (suffix === "B") return Math.round(base * 1_000_000_000);
  return Math.round(base);
}

/**
 * Resolves live YouTube subscriber count from a handle (@name) or channel URL without a password.
 * Uses YouTube Data API v3 when YOUTUBE_API_KEY is configured, or falls back to keyless
 * public channel metadata lookup when no API key is provided.
 */
async function fetchLiveYouTubeSubscribers(
  profileUrl: string,
  handle: string
): Promise<{ subscribersCount: number; channelId: string; resolvedHandle: string } | null> {
  const cleanHandle = handle.startsWith("@")
    ? handle
    : profileUrl.match(/@([a-zA-Z0-9._-]+)/)?.[0] || "";
  const channelMatch = profileUrl.match(/\/channel\/(UC[a-zA-Z0-9_-]+)/);

  const apiKey = serverEnv.youtubeApiKey;
  if (apiKey) {
    try {
      let url = "";
      if (channelMatch?.[1]) {
        url = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&id=${encodeURIComponent(
          channelMatch[1]
        )}&key=${encodeURIComponent(apiKey)}`;
      } else if (cleanHandle) {
        url = `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&forHandle=${encodeURIComponent(
          cleanHandle
        )}&key=${encodeURIComponent(apiKey)}`;
      }

      if (url) {
        const res = await fetch(url, { signal: AbortSignal.timeout(6000) });
        if (res.ok) {
          const data = (await res.json()) as {
            items?: Array<{
              id: string;
              snippet?: { title?: string; customUrl?: string };
              statistics?: { subscriberCount?: string };
            }>;
          };
          const item = data.items?.[0];
          if (item) {
            return {
              subscribersCount: Number(item.statistics?.subscriberCount || 0),
              channelId: item.id,
              resolvedHandle: item.snippet?.customUrl || item.snippet?.title || handle,
            };
          }
        }
      }
    } catch {
      // Fall through to keyless public lookup
    }
  }

  // Keyless public channel lookup (no YOUTUBE_API_KEY needed)
  try {
    const publicUrl = channelMatch?.[1]
      ? `https://www.youtube.com/channel/${encodeURIComponent(channelMatch[1])}`
      : cleanHandle
        ? `https://www.youtube.com/${encodeURIComponent(cleanHandle)}`
        : "";
    if (!publicUrl) return null;

    const res = await fetch(publicUrl, {
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
        "Accept-Language": "en-US,en;q=0.9",
      },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;
    const html = await res.text();
    const subMatch =
      html.match(/"subscriberCountText":\{"accessibility":\{"accessibilityData":\{"label":"([^"]+)"/) ||
      html.match(/"subscriberCountText":\{"simpleText":"([^"]+)"/) ||
      html.match(/"subscriberCountText":\{"runs":\[\{"text":"([^"]+)"/);
    const parsedSubs = parseYouTubeSubscriberText(subMatch?.[1]);
    if (parsedSubs === null) return null;

    const extIdMatch = html.match(/"externalId":"(UC[a-zA-Z0-9_-]+)"/);
    return {
      subscribersCount: parsedSubs,
      channelId: extIdMatch?.[1] || channelMatch?.[1] || "",
      resolvedHandle: cleanHandle || handle,
    };
  } catch {
    return null;
  }
}

export async function linkCreatorSocialProfile(params: {
  creatorId: string;
  platform: SocialPlatform;
  handle: string;
  profileUrl: string;
  followersCount: number;
  oauthPayload?: {
    accountId: string;
    accessToken?: string;
    refreshToken?: string;
  };
}) {
  let finalFollowers = params.followersCount;
  let finalHandle = params.handle.trim();
  let accountId = params.oauthPayload?.accountId || "";
  let verifiedBy: "oauth" | "pending_admin" = params.oauthPayload
    ? "oauth"
    : "pending_admin";

  if (!params.oauthPayload && params.platform === "youtube") {
    const liveYt = await fetchLiveYouTubeSubscribers(params.profileUrl, params.handle);
    if (liveYt) {
      finalFollowers = liveYt.subscribersCount;
      finalHandle = liveYt.resolvedHandle;
      accountId = liveYt.channelId;
      verifiedBy = "oauth";
    }
  }

  const minThreshold = ELIGIBILITY_THRESHOLDS[params.platform];
  const meetsThreshold = finalFollowers >= minThreshold;

  const accountPayload: DemoSocialAccount = {
    connected: true,
    handle: finalHandle,
    profileUrl: params.profileUrl.trim(),
    accountId: accountId || undefined,
    followersCount: finalFollowers,
    verifiedBy,
    eligible: meetsThreshold,
    encryptedAccessToken: params.oauthPayload?.accessToken
      ? encryptSecret(params.oauthPayload.accessToken)
      : undefined,
    encryptedRefreshToken: params.oauthPayload?.refreshToken
      ? encryptSecret(params.oauthPayload.refreshToken)
      : undefined,
    connectedAt: new Date().toISOString(),
  };

  const conn = await tryConnectDB();
  if (!conn) {
    const db = readDemoDb();
    const creator = db.creators.find((c) => c._id === params.creatorId);
    if (!creator) throw new Error("NOT_FOUND");
    creator.socialAccounts[params.platform] = accountPayload;
    creator.eligibilityStatus = evaluateSocialEligibility(creator.socialAccounts);
    writeDemoDb(db);
    return sanitizeCreatorForClient(creator);
  }

  const creator = await Creator.findById(params.creatorId);
  if (!creator) throw new Error("NOT_FOUND");

  const mongooseSocial: Record<string, unknown> = {
    ...accountPayload,
    connectedAt: new Date(),
  };
  creator.set(`socialAccounts.${params.platform}`, mongooseSocial);
  const plainSocial = {
    instagram: creator.socialAccounts.instagram,
    facebook: creator.socialAccounts.facebook,
    youtube: creator.socialAccounts.youtube,
  } as unknown as Record<SocialPlatform, Partial<DemoSocialAccount>>;
  creator.eligibilityStatus = evaluateSocialEligibility(plainSocial);
  await creator.save();
  return sanitizeCreatorForClient(creator);
}

export async function disconnectCreatorSocialProfile(
  creatorId: string,
  platform: SocialPlatform
) {
  const emptyAccount: DemoSocialAccount = {
    connected: false,
    followersCount: 0,
    verifiedBy: "none",
    eligible: false,
  };

  const conn = await tryConnectDB();
  if (!conn) {
    const db = readDemoDb();
    const creator = db.creators.find((c) => c._id === creatorId);
    if (!creator) throw new Error("NOT_FOUND");
    creator.socialAccounts[platform] = emptyAccount;
    creator.eligibilityStatus = evaluateSocialEligibility(creator.socialAccounts);
    writeDemoDb(db);
    return sanitizeCreatorForClient(creator);
  }

  const creator = await Creator.findById(creatorId);
  if (!creator) throw new Error("NOT_FOUND");
  creator.set(`socialAccounts.${platform}`, emptyAccount);
  const plainSocial = {
    instagram: creator.socialAccounts.instagram,
    facebook: creator.socialAccounts.facebook,
    youtube: creator.socialAccounts.youtube,
  } as unknown as Record<SocialPlatform, Partial<DemoSocialAccount>>;
  creator.eligibilityStatus = evaluateSocialEligibility(plainSocial);
  await creator.save();
  return sanitizeCreatorForClient(creator);
}

/**
 * Matches comment text against a creator's active trigger keywords (LINK, BUY, BOOK, MY BOOK, PRICE, etc.)
 */
export function matchCommentKeyword(
  commentText: string,
  keywords: string[]
): string | null {
  const normalized = (commentText || "").trim().toUpperCase();
  if (!normalized || !Array.isArray(keywords) || keywords.length === 0) {
    return null;
  }

  for (const rawKw of keywords) {
    const kw = rawKw.trim().toUpperCase();
    if (!kw) continue;
    const escaped = kw.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(`(^|\\b|\\s)${escaped}(\\b|\\s|$|[!?.])`, "i");
    if (regex.test(normalized) || normalized === kw) {
      return kw;
    }
  }
  return null;
}

export async function dispatchCommentAutoReply(params: {
  creatorId: string;
  platform: SocialPlatform;
  commentId?: string;
  commenterHandle: string;
  commentText: string;
  siteUrl: string;
}) {
  const baseSite = params.siteUrl.replace(/\/+$/, "");
  const conn = await tryConnectDB();

  let creatorPlain: DemoCreator | null = null;
  let mongoDoc: ICreator | null = null;
  if (!conn) {
    const db = readDemoDb();
    creatorPlain = db.creators.find((c) => c._id === params.creatorId) || null;
  } else {
    mongoDoc = await Creator.findById(params.creatorId);
    creatorPlain = mongoDoc
      ? (mongoDoc.toObject() as unknown as DemoCreator)
      : null;
  }

  if (!creatorPlain || creatorPlain.status === "blocked") {
    return { ok: false, reason: "Creator not active" };
  }

  const matched = matchCommentKeyword(
    params.commentText,
    creatorPlain.commentSettings?.keywords || []
  );
  if (!matched) {
    return { ok: true, skipped: true, reason: "No matching keyword" };
  }

  const bookLink = `${baseSite}/book/${creatorPlain.creatorSlug}?src=${params.platform}`;
  const isYt = params.platform === "youtube";
  const template = isYt
    ? creatorPlain.commentSettings.youtubeReplyTemplate
    : creatorPlain.commentSettings.dmMessageTemplate;
  const finalMessage = (template || "{{link}}")
    .replace(/\{\{link\}\}/g, bookLink)
    .replace(/\{\{BOOK_LINK\}\}/g, bookLink);

  let replyStatus: "sent" | "queued" | "skipped" | "failed" = "queued";
  let detail = `Ready with ${params.platform} tracking link (${bookLink})`;

  const platformAccount = creatorPlain.socialAccounts?.[params.platform];
  const accessToken = platformAccount?.encryptedAccessToken
    ? decryptSecret(platformAccount.encryptedAccessToken)
    : "";

  if (!isYt && accessToken && params.commentId && platformAccount?.accountId) {
    try {
      const apiUrl = `https://graph.facebook.com/v21.0/${encodeURIComponent(
        platformAccount.accountId
      )}/messages`;
      const res = await fetch(apiUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        body: JSON.stringify({
          recipient: { comment_id: params.commentId },
          message: { text: finalMessage },
        }),
        signal: AbortSignal.timeout(8000),
      });
      if (res.ok) {
        replyStatus = "sent";
        detail = `Auto-DM sent via Meta Graph API to ${params.commenterHandle}`;
        // Optionally post public Default Comment Reply (Meesho-style "Link sent to your DM!")
        const publicReplyText = creatorPlain.commentSettings?.defaultCommentReply?.trim();
        if (publicReplyText) {
          fetch(
            `https://graph.facebook.com/v21.0/${encodeURIComponent(params.commentId)}/replies`,
            {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${accessToken}`,
              },
              body: JSON.stringify({ message: publicReplyText }),
              signal: AbortSignal.timeout(6000),
            }
          ).catch(() => {});
        }
      } else {
        const errBody = await res.text();
        replyStatus = "failed";
        detail = `Meta Graph error (${res.status}): ${errBody.slice(0, 140)}`;
      }
    } catch (err) {
      replyStatus = "failed";
      detail = err instanceof Error ? err.message : "Meta Graph request failed";
    }
  } else if (isYt && accessToken && params.commentId) {
    try {
      const res = await fetch(
        `https://www.googleapis.com/youtube/v3/comments?part=snippet`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${accessToken}`,
          },
          body: JSON.stringify({
            snippet: {
              parentId: params.commentId,
              textOriginal: finalMessage,
            },
          }),
          signal: AbortSignal.timeout(8000),
        }
      );
      if (res.ok) {
        replyStatus = "sent";
        detail = `Public reply posted via YouTube Data API v3`;
      } else {
        const errBody = await res.text();
        replyStatus = "failed";
        detail = `YouTube API error (${res.status}): ${errBody.slice(0, 140)}`;
      }
    } catch (err) {
      replyStatus = "failed";
      detail = err instanceof Error ? err.message : "YouTube API request failed";
    }
  } else if (!accessToken) {
    replyStatus = "queued";
    detail = `Matched keyword "${matched}". Generated ready-to-send reply with ${params.platform} tracking link (${bookLink}).`;
  }

  if (!conn) {
    const db = readDemoDb();
    db.commentAutomationLogs.unshift({
      _id: newDemoId(),
      creatorId: params.creatorId,
      platform: params.platform,
      commentId: params.commentId,
      commenterHandle: params.commenterHandle,
      commentText: params.commentText,
      matchedKeyword: matched,
      replyStatus,
      detail,
      createdAt: new Date().toISOString(),
    });
    db.commentAutomationLogs = db.commentAutomationLogs.slice(0, 100);
    writeDemoDb(db);
  } else {
    await CommentAutomationLog.create({
      creatorId: params.creatorId,
      platform: params.platform,
      commentId: params.commentId,
      commenterHandle: params.commenterHandle,
      commentText: params.commentText,
      matchedKeyword: matched,
      replyStatus,
      detail,
    });
  }

  return { ok: true, matchedKeyword: matched, replyStatus, detail, messagePreview: finalMessage };
}

export async function recordCreatorLinkClick(creatorSlug: string) {
  const cleanSlug = creatorSlug.trim().toLowerCase();
  if (!cleanSlug) return null;

  const conn = await tryConnectDB();
  if (!conn) {
    const db = readDemoDb();
    const creator = db.creators.find(
      (c) => c.creatorSlug === cleanSlug && c.status === "active"
    );
    if (!creator) return null;
    creator.stats.totalClicks += 1;
    writeDemoDb(db);
    return sanitizeCreatorForClient(creator);
  }

  const creator = await Creator.findOneAndUpdate(
    { creatorSlug: cleanSlug, status: "active" },
    { $inc: { "stats.totalClicks": 1 } },
    { new: true }
  );
  return creator ? sanitizeCreatorForClient(creator) : null;
}

export async function resolveActiveEligibleCreatorBySlug(creatorSlug?: string) {
  const cleanSlug = (creatorSlug || "").trim().toLowerCase();
  if (!cleanSlug) return null;

  const conn = await tryConnectDB();
  if (!conn) {
    const db = readDemoDb();
    const creator = db.creators.find(
      (c) =>
        c.creatorSlug === cleanSlug &&
        c.status === "active" &&
        c.eligibilityStatus === "eligible"
    );
    return creator || null;
  }

  return Creator.findOne({
    creatorSlug: cleanSlug,
    status: "active",
    eligibilityStatus: "eligible",
  });
}

export async function requestCreatorWithdrawal(params: {
  creatorId: string;
  amountInr: number;
  method: "upi" | "bank";
  upiId?: string;
  accountHolderName?: string;
  bankName?: string;
  accountNumber?: string;
  ifscCode?: string;
}) {
  const cleanAmount = round2(params.amountInr);
  if (cleanAmount < 1) throw new Error("INVALID_AMOUNT");

  const payoutSnapshot =
    params.method === "upi"
      ? { upiId: params.upiId?.trim() }
      : {
          accountHolderName: params.accountHolderName?.trim(),
          bankName: params.bankName?.trim(),
          accountNumber: params.accountNumber?.trim(),
          ifscCode: params.ifscCode?.trim().toUpperCase(),
        };

  if (params.method === "upi" && !payoutSnapshot.upiId) {
    throw new Error("UPI_REQUIRED");
  }
  if (
    params.method === "bank" &&
    (!payoutSnapshot.accountNumber || !payoutSnapshot.ifscCode)
  ) {
    throw new Error("BANK_DETAILS_REQUIRED");
  }

  const conn = await tryConnectDB();
  if (!conn) {
    const db = readDemoDb();
    const creator = db.creators.find((c) => c._id === params.creatorId);
    if (!creator) throw new Error("NOT_FOUND");
    if (creator.status === "blocked") throw new Error("ACCOUNT_BLOCKED");
    if (creator.stats.availableBalanceInr < cleanAmount) {
      throw new Error("INSUFFICIENT_BALANCE");
    }

    creator.payoutDetails = { method: params.method, ...payoutSnapshot };
    creator.stats.availableBalanceInr = round2(
      creator.stats.availableBalanceInr - cleanAmount
    );
    creator.stats.pendingWithdrawalInr = round2(
      creator.stats.pendingWithdrawalInr + cleanAmount
    );

    const wd = {
      _id: newDemoId(),
      creatorId: creator._id,
      amountInr: cleanAmount,
      method: params.method,
      payoutSnapshot,
      status: "pending" as const,
      createdAt: new Date().toISOString(),
    };
    db.creatorWithdrawals.unshift(wd);
    writeDemoDb(db);
    return { withdrawal: wd, creator: sanitizeCreatorForClient(creator) };
  }

  const updatedCreator = await Creator.findOneAndUpdate(
    {
      _id: params.creatorId,
      status: "active",
      "stats.availableBalanceInr": { $gte: cleanAmount },
    },
    {
      $set: {
        payoutDetails: { method: params.method, ...payoutSnapshot },
      },
      $inc: {
        "stats.availableBalanceInr": -cleanAmount,
        "stats.pendingWithdrawalInr": cleanAmount,
      },
    },
    { new: true }
  );

  if (!updatedCreator) {
    throw new Error("INSUFFICIENT_BALANCE");
  }

  const withdrawal = await CreatorWithdrawal.create({
    creatorId: updatedCreator._id,
    amountInr: cleanAmount,
    method: params.method,
    payoutSnapshot,
    status: "pending",
  });

  return {
    withdrawal: withdrawal.toObject(),
    creator: sanitizeCreatorForClient(updatedCreator),
  };
}
