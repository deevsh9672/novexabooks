import crypto from "crypto";
import { serverEnv } from "./env";

export function sha256(input: string): string {
  return crypto.createHash("sha256").update(input, "utf8").digest("hex");
}

export function generateOpaqueToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  if (!a || !b || a.length !== b.length) return false;
  const bufA = Buffer.from(a, "utf8");
  const bufB = Buffer.from(b, "utf8");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Signs an arbitrary JSON payload with HMAC-SHA256 and an expiration timestamp.
 * Format: <base64url(payload)>.<hex(hmac)>
 */
export function signPayload<T extends Record<string, unknown>>(
  payload: T,
  secret: string,
  ttlSeconds: number
): string {
  const fullPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(fullPayload), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("hex");
  return `${encoded}.${sig}`;
}

export function verifySignedPayload<T extends Record<string, unknown>>(
  token: string,
  secret: string
): (T & { exp: number }) | null {
  if (!token || !token.includes(".")) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  const expectedSig = crypto
    .createHmac("sha256", secret)
    .update(encoded)
    .digest("hex");

  if (!timingSafeEqualHex(sig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as T & { exp?: number };
    if (
      typeof parsed.exp !== "number" ||
      parsed.exp < Math.floor(Date.now() / 1000)
    ) {
      return null;
    }
    return parsed as T & { exp: number };
  } catch {
    return null;
  }
}

/**
 * Verifies Razorpay webhook signature (`x-razorpay-signature`) against raw body.
 */
export function verifyRazorpayWebhookSignature(
  rawBody: string,
  signature: string,
  webhookSecret = serverEnv.razorpayWebhookSecret
): boolean {
  if (!rawBody || !signature || !webhookSecret) return false;
  const expected = crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBody, "utf8")
    .digest("hex");
  return timingSafeEqualHex(expected, signature);
}

/**
 * Generates Bunny Stream tokenized embed URL.
 * Docs: SHA256_HEX(token_security_key + video_id + expiration)
 */
export function signBunnyStreamUrl(
  videoId: string,
  ttlSeconds = 1800
): { embedUrl: string; signed: boolean } {
  const libraryId = process.env.BUNNY_STREAM_LIBRARY_ID || "";
  const tokenKey = process.env.BUNNY_STREAM_TOKEN_KEY || "";

  if (!libraryId || !videoId) {
    return { embedUrl: "", signed: false };
  }

  const expires = Math.floor(Date.now() / 1000) + ttlSeconds;
  if (!tokenKey) {
    return {
      embedUrl: `https://iframe.mediadelivery.net/embed/${libraryId}/${videoId}?autoplay=false&preload=true`,
      signed: false,
    };
  }

  const token = crypto
    .createHash("sha256")
    .update(`${tokenKey}${videoId}${expires}`, "utf8")
    .digest("hex");

  return {
    embedUrl: `https://iframe.mediadelivery.net/embed/${libraryId}/${videoId}?token=${token}&expires=${expires}&autoplay=false&preload=true`,
    signed: true,
  };
}
