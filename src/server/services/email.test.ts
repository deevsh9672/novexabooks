import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  diagnoseEmailDeliveryError,
  isBrevoConfigured,
  isSmtpConfigured,
  resolveEmailProvider,
  sendOrderConfirmationEmail,
  sendPasswordChangedEmail,
  sendPasswordResetEmail,
  sendViaBrevo,
} from "./email.service";

describe("Brevo transactional email service", () => {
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

  it("resolves Brevo as primary email provider when BREVO_API_KEY is configured", () => {
    process.env.EMAIL_PROVIDER = "brevo";
    process.env.BREVO_API_KEY = "xkeysib-real-test-key-123456";
    expect(isBrevoConfigured()).toBe(true);
    expect(resolveEmailProvider()).toBe("brevo");
  });

  it("falls back to dev console logger when API keys are placeholders", () => {
    process.env.EMAIL_PROVIDER = "brevo";
    process.env.BREVO_API_KEY = "xkeysib-xxxxxxxxxxxxxxxxxxxx";
    process.env.RESEND_API_KEY = "";
    process.env.BREVO_SMTP_LOGIN = "";
    process.env.SMTP_USER = "";
    expect(isBrevoConfigured()).toBe(false);
    expect(resolveEmailProvider()).toBe("dev");
  });

  it("prioritizes Brevo SMTP relay when BREVO_SMTP_LOGIN + xsmtpsib- key are configured", () => {
    process.env.EMAIL_PROVIDER = "brevo";
    process.env.BREVO_API_KEY = "xsmtpsib-smtp-only-key-123";
    process.env.BREVO_SMTP_LOGIN = "8abc01@smtp-brevo.com";
    expect(isBrevoConfigured()).toBe(false);
    expect(isSmtpConfigured()).toBe(true);
    expect(resolveEmailProvider()).toBe("smtp");
  });

  it("dispatches Brevo v3 SMTP API request with proper headers and payload", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ messageId: "<brevo-msg-123>" }),
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const result = await sendViaBrevo({
      to: "reader@example.in",
      toName: "Aarav",
      subject: "Order Confirmed",
      htmlContent: "<h1>Welcome</h1>",
      apiKey: "xkeysib-live-unit-test",
      senderName: "SOVEREIGN Press",
      senderEmail: "orders@sovereignpress.in",
    });

    expect(result).toEqual({
      ok: true,
      provider: "brevo",
      messageId: "<brevo-msg-123>",
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.brevo.com/v3/smtp/email");
    expect(init.method).toBe("POST");
    expect(init.headers["api-key"]).toBe("xkeysib-live-unit-test");

    const parsedBody = JSON.parse(init.body);
    expect(parsedBody.sender).toEqual({
      name: "SOVEREIGN Press",
      email: "orders@sovereignpress.in",
    });
    expect(parsedBody.to).toEqual([{ email: "reader@example.in", name: "Aarav" }]);
    expect(parsedBody.htmlContent).toBe("<h1>Welcome</h1>");
  });

  it("renders React Email template to HTML and sends via Brevo", async () => {
    process.env.EMAIL_PROVIDER = "brevo";
    process.env.BREVO_API_KEY = "xkeysib-live-unit-test";
    process.env.EMAIL_FROM_NAME = "SOVEREIGN Press";
    process.env.EMAIL_FROM_ADDRESS = "orders@sovereignpress.in";

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ messageId: "<brevo-rendered-1>" }),
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const res = await sendOrderConfirmationEmail({
      to: "buyer@india.in",
      customerName: "Rohan",
      productTitle: "The Sovereign Playbook",
      orderNumber: "SOV-2026-99999",
      amountInr: 499,
      accessUrl: "https://sovereignpress.in/access/tok123",
    });

    expect(res).toMatchObject({ ok: true, provider: "brevo" });
    const parsedBody = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(parsedBody.htmlContent).toContain("SOV-2026-99999");
    expect(parsedBody.htmlContent).toContain("https://sovereignpress.in/access/tok123");
    expect(parsedBody.htmlContent).toContain("Open My Book Now");
  });

  it("throws descriptive error when Brevo returns non-2xx", async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 401,
      text: async () => '{"message":"Key not found"}',
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    await expect(
      sendViaBrevo({
        to: "a@b.com",
        subject: "Test",
        htmlContent: "<p>Hi</p>",
        apiKey: "bad-key",
      })
    ).rejects.toThrow("Brevo API error (401)");
  });

  it("rejects Brevo SMTP key (xsmtpsib-) with clear API key instructions", async () => {
    await expect(
      sendViaBrevo({
        to: "a@b.com",
        subject: "Test",
        htmlContent: "<p>Hi</p>",
        apiKey: "xsmtpsib-wrong-key-type",
      })
    ).rejects.toThrow('starts with "xsmtpsib-"');
  });

  it("diagnoses Brevo IP block, sender validation, and SMTP key errors cleanly", () => {
    expect(
      diagnoseEmailDeliveryError(
        new Error('Brevo API error (401): {"message":"We noticed an unrecognised IP address 145.223.19.88"}')
      )
    ).toContain("145.223.19.88");
    expect(
      diagnoseEmailDeliveryError(
        new Error('Brevo API error (400): {"message":"sender is not valid"}')
      )
    ).toContain("not verified");
    expect(
      diagnoseEmailDeliveryError(
        new Error('BREVO_API_KEY starts with "xsmtpsib-"')
      )
    ).toContain("xkeysib-");
    expect(
      diagnoseEmailDeliveryError(
        new Error("Resend API error (403): You can only send testing emails to your own email address")
      )
    ).toContain("resend.com/domains");
    expect(
      diagnoseEmailDeliveryError(
        new Error("Resend API error (401): API key is invalid")
      )
    ).toContain("EMAIL_PROVIDER=smtp");
  });

  it("sends forgot-password reset and change-password security emails via Brevo", async () => {
    process.env.EMAIL_PROVIDER = "brevo";
    process.env.BREVO_API_KEY = "xkeysib-live-unit-test";
    process.env.EMAIL_FROM_NAME = "novexabooks Press";
    process.env.EMAIL_FROM_ADDRESS = "novexabook22@gmail.com";

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({ messageId: "<brevo-sec-1>" }),
    });
    globalThis.fetch = fetchMock as unknown as typeof fetch;

    const resetRes = await sendPasswordResetEmail({
      to: "user@example.in",
      customerName: "Aarav",
      accountLabel: "Book Reader Account",
      resetUrl: "https://novexabooks.com/access/tok123?reset=1",
    });
    expect(resetRes).toMatchObject({ ok: true, provider: "brevo" });
    const resetBody = JSON.parse(fetchMock.mock.calls[0][1].body);
    expect(resetBody.sender.email).toBe("novexabook22@gmail.com");
    expect(resetBody.htmlContent).toContain("Set New Password");
    expect(resetBody.htmlContent).toContain("?reset=1");

    const changedRes = await sendPasswordChangedEmail({
      to: "user@example.in",
      customerName: "Aarav",
      accountLabel: "Creator Club Account",
      loginUrl: "https://novexabooks.com/creator-club",
    });
    expect(changedRes).toMatchObject({ ok: true, provider: "brevo" });
    const changedBody = JSON.parse(fetchMock.mock.calls[1][1].body);
    expect(changedBody.htmlContent).toContain("Password Updated Successfully");
    expect(changedBody.htmlContent).toContain("Creator Club Account");
  });
});
