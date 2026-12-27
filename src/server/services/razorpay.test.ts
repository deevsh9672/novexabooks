import crypto from "crypto";
import { describe, expect, it, vi } from "vitest";
import {
  verifyRazorpayPaymentSignature,
  verifyRazorpayWebhookSignature,
} from "../lib/crypto";
import {
  createRazorpayOrder,
  createRazorpayPaymentLink,
  getRazorpayClient,
  isRazorpayConfigured,
} from "./razorpay.service";

describe("Razorpay payment & webhook signature verification", () => {
  it("detects configured Razorpay test credentials", () => {
    process.env.RAZORPAY_KEY_ID = "rzp_test_dummykey000001";
    process.env.RAZORPAY_KEY_SECRET = "dummy_test_secret_000001";
    expect(isRazorpayConfigured()).toBe(true);
  });

  it("validates HMAC-SHA256 checkout signature (order_id|payment_id)", () => {
    const secret = "dummy_test_secret_000001";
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
    const secret = "dummy_test_secret_000001";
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

  it("creates a ₹159 Razorpay order with 15900 paise via configured client", async () => {
    process.env.RAZORPAY_KEY_ID = "rzp_test_dummykey000001";
    process.env.RAZORPAY_KEY_SECRET = "dummy_test_secret_000001";
    const client = getRazorpayClient();
    const spy = vi
      .spyOn(client.orders, "create")
      .mockResolvedValueOnce({
        id: "order_Mocked159Inr",
        amount: 15900,
        currency: "INR",
      } as never);

    try {
      const receipt = `SOV-TEST-${Date.now()}`;
      const created = await createRazorpayOrder({
        amountInr: 159,
        receipt,
      });
      expect(spy).toHaveBeenCalledWith({
        amount: 15900,
        currency: "INR",
        receipt,
        notes: undefined,
      });
      expect(created.isMock).toBe(false);
      expect(created.id).toBe("order_Mocked159Inr");
      expect(created.amountPaise).toBe(15900);
      expect(created.currency).toBe("INR");
    } finally {
      spy.mockRestore();
    }
  });

  it("defaults paymentGateway to razorpay when PAYMENT_GATEWAY is unset", async () => {
    const prevGw = process.env.PAYMENT_GATEWAY;
    const prevCfId = process.env.CASHFREE_APP_ID;
    const prevCfSec = process.env.CASHFREE_SECRET_KEY;
    delete process.env.PAYMENT_GATEWAY;
    delete process.env.CASHFREE_APP_ID;
    delete process.env.CASHFREE_SECRET_KEY;
    try {
      const { serverEnv } = await import("../lib/env");
      expect(serverEnv.paymentGateway).toBe("razorpay");
    } finally {
      if (prevGw !== undefined) process.env.PAYMENT_GATEWAY = prevGw;
      if (prevCfId !== undefined) process.env.CASHFREE_APP_ID = prevCfId;
      if (prevCfSec !== undefined) process.env.CASHFREE_SECRET_KEY = prevCfSec;
    }
  });

  it("surfaces descriptive Error when Razorpay SDK rejects with a 401 plain object", async () => {
    process.env.RAZORPAY_KEY_ID = "rzp_test_dummykey000001";
    process.env.RAZORPAY_KEY_SECRET = "dummy_test_secret_000001";
    const client = getRazorpayClient();
    const spy = vi.spyOn(client.orders, "create").mockRejectedValueOnce({
      statusCode: 401,
      error: { code: "BAD_REQUEST_ERROR", description: "Authentication failed" },
    } as never);

    try {
      await expect(
        createRazorpayOrder({
          amountInr: 159,
          receipt: `SOV-401-${Date.now()}`,
        })
      ).rejects.toThrow("Razorpay Authentication failed (401)");
    } finally {
      spy.mockRestore();
    }
  });

  it("creates shareable Razorpay Payment Link with normalized +91 contact and production callback", async () => {
    process.env.RAZORPAY_KEY_ID = "rzp_test_dummykey000001";
    process.env.RAZORPAY_KEY_SECRET = "dummy_test_secret_000001";
    const client = getRazorpayClient();
    const spy = vi
      .spyOn(client.paymentLink, "create")
      .mockResolvedValueOnce({
        id: "plink_Mocked159",
        short_url: "https://rzp.io/rzp/mocked159",
      } as never);

    try {
      const link = await createRazorpayPaymentLink({
        orderNumber: "SOV-2026-PLINK1",
        amountInr: 159,
        description: "The Novexabooks Playbook",
        customerName: "Faim Bhai",
        customerEmail: "faim@novexabooks.com",
        customerPhone: "8860354119",
        siteUrl: "https://novexabooks.com",
      });
      expect(link.id).toBe("plink_Mocked159");
      expect(link.shortUrl).toBe("https://rzp.io/rzp/mocked159");
      expect(spy).toHaveBeenCalledWith(
        expect.objectContaining({
          amount: 15900,
          currency: "INR",
          reference_id: "SOV-2026-PLINK1",
          callback_url: "https://novexabooks.com/thank-you?orderId=SOV-2026-PLINK1",
          customer: expect.objectContaining({ contact: "+918860354119" }),
        })
      );
    } finally {
      spy.mockRestore();
    }
  });

  it("creates direct Razorpay UPI Link (upi_link: true) for PhonePe/GPay/Paytm + QR", async () => {
    process.env.RAZORPAY_KEY_ID = "rzp_test_dummykey000001";
    process.env.RAZORPAY_KEY_SECRET = "dummy_test_secret_000001";
    const client = getRazorpayClient();
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(null, {
        status: 302,
        headers: {
          location:
            "upi://pay?pa=novexabooks.rzp@rxairtel&pn=Novexabooks&am=159.00&cu=INR&tr=mock_tr_159",
        },
      })
    );
    const spy = vi
      .spyOn(client.paymentLink, "create")
      .mockResolvedValueOnce({
        id: "plink_MockedUpi159",
        short_url: "https://rzp.io/rzp/upimock159",
      } as never);

    try {
      const link = await createRazorpayPaymentLink({
        orderNumber: "SOV-2026-UPIQR1",
        amountInr: 159,
        description: "The Novexabooks Playbook",
        customerName: "UPI Buyer",
        customerEmail: "upi@novexabooks.com",
        customerPhone: "9876543210",
        upiOnly: true,
      });
      expect(link.id).toBe("plink_MockedUpi159");
      expect(link.upiIntentUrl).toContain("upi://pay?");
      expect(link.qrDataUrl).toMatch(/^data:image\/png;base64,/);
      expect(spy).toHaveBeenCalledWith(
        expect.objectContaining({
          upi_link: true,
          amount: 15900,
          currency: "INR",
          reference_id: "SOV-2026-UPIQR1",
        })
      );
    } finally {
      spy.mockRestore();
      fetchSpy.mockRestore();
    }
  });
});
