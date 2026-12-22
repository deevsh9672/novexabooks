import crypto from "crypto";
import { describe, expect, it } from "vitest";
import {
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from "../lib/crypto";
import { createRazorpayOrder, isRazorpayConfigured } from "./razorpay.service";

describe("Razorpay payment & webhook signature verification", () => {
  it("detects configured Razorpay test credentials", () => {
    process.env.RAZORPAY_KEY_ID = "rzp_test_UF2PyFBQdSQXSh";
    process.env.RAZORPAY_KEY_SECRET = "TUNmu83QW4b2h01FtN2AhjSg";
    expect(isRazorpayConfigured()).toBe(true);
  });

  it("validates HMAC-SHA256 checkout signature (order_id|payment_id)", () => {
    const secret = "TUNmu83QW4b2h01FtN2AhjSg";
    const orderId = "order_RzpTest123";
    const paymentId = "pay_RzpTest456";
    const validSig = crypto
      .createHmac("sha256", secret)
      .update(`${orderId}|${paymentId}`, "utf8")
      .digest("hex");

    expect(
      verifyRazorpayPaymentSignature(orderId, paymentId, validSig, secret)
    ).toBe(true);
    expect(
      verifyRazorpayPaymentSignature(orderId, paymentId, "0".repeat(64), secret)
    ).toBe(false);
  });

  it("validates x-razorpay-signature webhook payload HMAC", () => {
    const secret = "TUNmu83QW4b2h01FtN2AhjSg";
    const rawBody = JSON.stringify({
      event: "payment.captured",
      payload: { payment: { entity: { id: "pay_123", order_id: "order_123" } } },
    });
    const validSig = crypto
      .createHmac("sha256", secret)
      .update(rawBody, "utf8")
      .digest("hex");

    expect(verifyRazorpayWebhookSignature(rawBody, validSig, secret)).toBe(true);
    expect(
      verifyRazorpayWebhookSignature(rawBody, "invalid_sig", secret)
    ).toBe(false);
  });

  it("creates a real ₹159 Razorpay order with the configured test keys", async () => {
    process.env.RAZORPAY_KEY_ID = "rzp_test_UF2PyFBQdSQXSh";
    process.env.RAZORPAY_KEY_SECRET = "TUNmu83QW4b2h01FtN2AhjSg";
    const created = await createRazorpayOrder({
      amountInr: 159,
      receipt: `SOV-TEST-${Date.now()}`,
    });
    expect(created.isMock).toBe(false);
    expect(created.id.startsWith("order_")).toBe(true);
    expect(created.amountPaise).toBe(15900);
    expect(created.currency).toBe("INR");
  });
});
