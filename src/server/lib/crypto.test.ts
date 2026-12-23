import { describe, expect, it } from "vitest";
import crypto from "crypto";
import {
  sha256,
  signPayload,
  verifySignedPayload,
  verifyRazorpayWebhookSignature,
  signBunnyStreamUrl,
} from "./crypto";

describe("crypto security helpers", () => {
  it("hashes tokens deterministically with SHA-256", () => {
    const hash = sha256("secret-token");
    expect(hash).toHaveLength(64);
    expect(hash).toBe(sha256("secret-token"));
  });

  it("signs and verifies short-lived HMAC payloads", () => {
    const secret = "unit-test-secret-key-12345";
    const token = signPayload({ page: 4, grantId: "abc" }, secret, 60);
    const decoded = verifySignedPayload<{ page: number; grantId: string }>(
      token,
      secret
    );
    expect(decoded).not.toBeNull();
    expect(decoded?.page).toBe(4);
    expect(decoded?.grantId).toBe("abc");

    // Tampered token must fail (ensure mutated suffix always differs from token)
    const tampered = token.slice(0, -2) + (token.endsWith("ff") ? "aa" : "ff");
    expect(verifySignedPayload(tampered, secret)).toBeNull();
  });

  it("rejects expired signed payloads", () => {
    const secret = "unit-test-secret-key-12345";
    const token = signPayload({ page: 1 }, secret, -5);
    expect(verifySignedPayload(token, secret)).toBeNull();
  });

  it("verifies Razorpay webhook HMAC-SHA256 signatures strictly", () => {
    const secret = "rp_webhook_secret_test";
    const rawBody = JSON.stringify({ event: "payment.captured" });
    const sig = crypto
      .createHmac("sha256", secret)
      .update(rawBody, "utf8")
      .digest("hex");

    expect(verifyRazorpayWebhookSignature(rawBody, sig, secret)).toBe(true);
    expect(
      verifyRazorpayWebhookSignature(rawBody + " ", sig, secret)
    ).toBe(false);
    expect(
      verifyRazorpayWebhookSignature(rawBody, "bad-sig", secret)
    ).toBe(false);
  });

  it("generates tokenized Bunny Stream URL when library and key are provided", () => {
    process.env.BUNNY_STREAM_LIBRARY_ID = "12345";
    process.env.BUNNY_STREAM_TOKEN_KEY = "bunny-secret";
    const res = signBunnyStreamUrl("vid-abc", 600);
    expect(res.signed).toBe(true);
    expect(res.embedUrl).toContain("https://iframe.mediadelivery.net/embed/12345/vid-abc");
    expect(res.embedUrl).toContain("token=");
    expect(res.embedUrl).toContain("expires=");
  });
});
