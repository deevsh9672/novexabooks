import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import crypto from "crypto";
import {
  createCashfreeOrder,
  fetchCashfreeOrderStatus,
  getCashfreeBaseUrl,
  isCashfreeConfigured,
  verifyCashfreeWebhookSignature,
} from "./cashfree.service";

describe("Cashfree PG v3 service & webhook verification", () => {
  const origEnv = { ...process.env };
  const origFetch = globalThis.fetch;

  beforeEach(() => {
    process.env = { ...origEnv };
  });

  afterEach(() => {
    process.env = origEnv;
    globalThis.fetch = origFetch;
    vi.restoreAllMocks();
  });

  it("detects placeholder vs configured Cashfree credentials and env URLs", () => {
    process.env.CASHFREE_APP_ID = "TEST_xxxxxxxx";
    process.env.CASHFREE_SECRET_KEY = "cfsk_ma_test_xxxx";
    expect(isCashfreeConfigured()).toBe(false);

    process.env.CASHFREE_APP_ID = "TEST123456";
    process.env.CASHFREE_SECRET_KEY = "cfsk_ma_test_secret_abc";
    process.env.CASHFREE_ENV = "sandbox";
    expect(isCashfreeConfigured()).toBe(true);
    expect(getCashfreeBaseUrl()).toBe("https://sandbox.cashfree.com/pg");

    process.env.CASHFREE_ENV = "production";
    expect(getCashfreeBaseUrl()).toBe("https://api.cashfree.com/pg");
  });

  it("verifies Cashfree Base64 HMAC-SHA256 webhook signatures strictly", () => {
    const secret = "cf_webhook_secret_test";
    const timestamp = "1797175482000";
    const rawBody = JSON.stringify({
      type: "PAYMENT_SUCCESS_WEBHOOK",
      data: { order: { order_id: "SOV-2026-10001" } },
    });

    const sig = crypto
      .createHmac("sha256", secret)
      .update(`${timestamp}${rawBody}`, "utf8")
      .digest("base64");

    expect(verifyCashfreeWebhookSignature(rawBody, timestamp, sig, secret)).toBe(true);
    expect(verifyCashfreeWebhookSignature(rawBody, "1797175482001", sig, secret)).toBe(false);
    expect(verifyCashfreeWebhookSignature(rawBody + " ", timestamp, sig, secret)).toBe(false);
    expect(verifyCashfreeWebhookSignature(rawBody, timestamp, "bad-sig", secret)).toBe(false);
  });

  it("creates Cashfree PG v3 order in INR rupees with proper headers", async () => {
    process.env.CASHFREE_APP_ID = "TEST_APP_ID_123";
    process.env.CASHFREE_SECRET_KEY = "cfsk_ma_test_live_unit";
    process.env.CASHFREE_ENV = "sandbox";

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        cf_order_id: 987654,
        order_id: "SOV-2026-88888",
        payment_session_id: "session_cf_test_xyz",
      }),
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await createCashfreeOrder({
      orderNumber: "SOV-2026-88888",
      amountInr: 449,
      customerId: "u123",
      customerName: "Rohan",
      customerEmail: "rohan@example.in",
      customerPhone: "+91 9876543210",
      note: "The Sovereign Playbook",
    });

    expect(result).toEqual({
      gatewayOrderId: "SOV-2026-88888",
      paymentSessionId: "session_cf_test_xyz",
      cfOrderId: "987654",
      env: "sandbox",
      isMock: false,
    });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://sandbox.cashfree.com/pg/orders");
    expect(init.headers["x-client-id"]).toBe("TEST_APP_ID_123");
    expect(init.headers["x-client-secret"]).toBe("cfsk_ma_test_live_unit");
    expect(init.headers["x-api-version"]).toBe("2023-08-01");

    const payload = JSON.parse(init.body);
    expect(payload.order_amount).toBe(449);
    expect(payload.order_currency).toBe("INR");
    expect(payload.customer_details.customer_phone).toBe("9876543210");
    expect(payload.order_meta.notify_url).toContain("/api/webhooks/cashfree");
  });

  it("verifies Cashfree PAID status + captured payment ID server-to-server", async () => {
    process.env.CASHFREE_APP_ID = "TEST_APP_ID_123";
    process.env.CASHFREE_SECRET_KEY = "cfsk_ma_test_live_unit";
    process.env.CASHFREE_ENV = "sandbox";

    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          order_id: "SOV-2026-48854",
          order_status: "PAID",
          order_amount: 499,
        }),
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [
          {
            cf_payment_id: "1485721473279788032",
            payment_status: "SUCCESS",
            is_captured: true,
          },
        ],
      });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const verified = await fetchCashfreeOrderStatus("SOV-2026-48854");
    expect(verified).toEqual({
      ok: true,
      orderStatus: "PAID",
      orderAmount: 499,
      paymentId: "1485721473279788032",
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(fetchMock.mock.calls[0][0]).toBe(
      "https://sandbox.cashfree.com/pg/orders/SOV-2026-48854"
    );
    expect(fetchMock.mock.calls[1][0]).toBe(
      "https://sandbox.cashfree.com/pg/orders/SOV-2026-48854/payments"
    );
  });

  it("retries transient 504 HTML gateway timeouts and sanitizes persistent HTML errors", async () => {
    process.env.CASHFREE_APP_ID = "TEST_APP_ID_123";
    process.env.CASHFREE_SECRET_KEY = "cfsk_ma_test_live_unit";
    process.env.CASHFREE_ENV = "sandbox";

    const html504 =
      "<html><head><title>504 Gateway Time-out</title></head><body><center><h1>504 Gateway Time-out</h1></center><hr><center>openresty</center></body></html>";

    const fetchRetryMock = vi
      .fn()
      .mockResolvedValueOnce({
        ok: false,
        status: 504,
        text: async () => html504,
      })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          cf_order_id: 112233,
          order_id: "SOV-2026-RETRY1",
          payment_session_id: "session_retry_ok",
        }),
      });
    globalThis.fetch = fetchRetryMock as unknown as typeof fetch;

    const okResult = await createCashfreeOrder({
      orderNumber: "SOV-2026-RETRY1",
      amountInr: 116.82,
      customerId: "u456",
      customerName: "Arjun",
      customerEmail: "arjun@novexabooks.com",
      customerPhone: "09672520211",
    });

    expect(fetchRetryMock).toHaveBeenCalledTimes(2);
    expect(okResult.paymentSessionId).toBe("session_retry_ok");

    const fetchAlways504 = vi.fn().mockResolvedValue({
      ok: false,
      status: 504,
      text: async () => html504,
    });
    globalThis.fetch = fetchAlways504 as unknown as typeof fetch;

    await expect(
      createCashfreeOrder({
        orderNumber: "SOV-2026-FAIL504",
        amountInr: 116.82,
        customerId: "u456",
        customerName: "Arjun",
        customerEmail: "arjun@novexabooks.com",
        customerPhone: "09672520211",
      })
    ).rejects.toThrow("Cashfree payment gateway is temporarily busy (504)");
    expect(fetchAlways504).toHaveBeenCalledTimes(3);
  });
});
