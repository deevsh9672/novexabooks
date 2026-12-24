import type * as React from "react";
import { render } from "@react-email/components";
import nodemailer from "nodemailer";
import { Resend } from "resend";
import { brandConfig } from "@/config/brand";
import { serverEnv } from "../lib/env";
import { OrderConfirmationEmail } from "../emails/OrderConfirmationEmail";
import { AccessResendEmail } from "../emails/AccessResendEmail";
import { RefundNoticeEmail } from "../emails/RefundNoticeEmail";
import { AbandonedCheckoutEmail } from "../emails/AbandonedCheckoutEmail";
import { WelcomeSubscriberEmail } from "../emails/WelcomeSubscriberEmail";
import { PasswordResetEmail } from "../emails/PasswordResetEmail";
import { PasswordChangedEmail } from "../emails/PasswordChangedEmail";

export function isBrevoConfigured(): boolean {
  const key = serverEnv.brevoApiKey.trim();
  return Boolean(key && !key.includes("xxxx") && !key.startsWith("xsmtpsib-"));
}

export function isSmtpConfigured(): boolean {
  return Boolean(
    serverEnv.smtpUser &&
      serverEnv.smtpPass &&
      !serverEnv.smtpPass.includes("xxxx")
  );
}

export function isResendConfigured(): boolean {
  const key = process.env.RESEND_API_KEY || "";
  return Boolean(key && !key.includes("xxxx"));
}

export function resolveEmailProvider(): "brevo" | "smtp" | "resend" | "dev" {
  const order = getProviderPriorityOrder();
  return order[0] || "dev";
}

function getProviderPriorityOrder(): Array<"brevo" | "smtp" | "resend"> {
  const configured: Array<"brevo" | "smtp" | "resend"> = [];
  const preferred = serverEnv.emailProvider;

  const isAvail: Record<"brevo" | "smtp" | "resend", boolean> = {
    brevo: isBrevoConfigured(),
    smtp: isSmtpConfigured(),
    resend: isResendConfigured(),
  };

  // If BREVO_SMTP_LOGIN + xsmtpsib- key is set, treat "smtp" as preferred Brevo path
  const startProvider: "brevo" | "smtp" | "resend" =
    preferred === "brevo" && !isAvail.brevo && isAvail.smtp
      ? "smtp"
      : preferred;

  if (isAvail[startProvider]) configured.push(startProvider);
  for (const p of ["smtp", "brevo", "resend"] as const) {
    if (isAvail[p] && !configured.includes(p)) {
      configured.push(p);
    }
  }
  return configured;
}

export async function sendViaSmtp(params: {
  to: string;
  toName?: string;
  subject: string;
  htmlContent: string;
}) {
  if (!isSmtpConfigured()) {
    throw new Error("SMTP credentials (SMTP_USER / BREVO_SMTP_LOGIN + password) are not configured");
  }

  const transporter = nodemailer.createTransport({
    host: serverEnv.smtpHost,
    port: serverEnv.smtpPort,
    secure: serverEnv.smtpPort === 465,
    auth: {
      user: serverEnv.smtpUser,
      pass: serverEnv.smtpPass,
    },
  });

  const info = await transporter.sendMail({
    from: `"${serverEnv.emailFromName || brandConfig.name}" <${serverEnv.emailFromAddress}>`,
    to: params.toName ? `"${params.toName}" <${params.to}>` : params.to,
    subject: params.subject,
    html: params.htmlContent,
  });

  return { ok: true, provider: "smtp" as const, messageId: info.messageId };
}

export async function sendViaBrevo(params: {
  to: string;
  toName?: string;
  subject: string;
  htmlContent: string;
  apiKey?: string;
  senderName?: string;
  senderEmail?: string;
}) {
  const apiKey = (params.apiKey || serverEnv.brevoApiKey).trim();
  if (!apiKey) {
    throw new Error("BREVO_API_KEY is missing");
  }
  if (apiKey.startsWith("xsmtpsib-")) {
    throw new Error(
      'BREVO_API_KEY starts with "xsmtpsib-" (an SMTP key). Brevo REST API (/v3/smtp/email) requires a v3 API key starting with "xkeysib-" from Brevo Dashboard -> SMTP & API -> API Keys.'
    );
  }

  const response = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      accept: "application/json",
      "content-type": "application/json",
      "api-key": apiKey,
    },
    body: JSON.stringify({
      sender: {
        name: params.senderName || serverEnv.emailFromName || brandConfig.name,
        email: params.senderEmail || serverEnv.emailFromAddress,
      },
      to: [
        {
          email: params.to,
          ...(params.toName ? { name: params.toName } : {}),
        },
      ],
      subject: params.subject,
      htmlContent: params.htmlContent,
    }),
  });

  if (!response.ok) {
    const errBody = await response.text();
    throw new Error(`Brevo API error (${response.status}): ${errBody}`);
  }

  const data = (await response.json()) as { messageId?: string };
  return { ok: true, provider: "brevo" as const, messageId: data.messageId };
}

/**
 * Maps provider errors to a safe, actionable message without exposing secrets.
 */
export function diagnoseEmailDeliveryError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || "");
  const lower = raw.toLowerCase();

  if (lower.includes("only send testing emails to your own email address")) {
    return "Resend test mode only delivers to your own Resend email until you verify novexabooks.com at resend.com/domains.";
  }
  if (lower.includes("resend api error") && lower.includes("not verified")) {
    return "Sender domain is not verified in Resend. Verify novexabooks.com at resend.com/domains or use onboarding@resend.dev.";
  }
  if (
    lower.includes("resend api error") &&
    (lower.includes("401") || lower.includes("invalid") || lower.includes("api key"))
  ) {
    return "Resend API key is invalid or expired (401). Set EMAIL_PROVIDER=smtp with Brevo SMTP credentials (SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS) and clear RESEND_API_KEY in Hostinger Environment Variables, then redeploy.";
  }
  if (lower.includes("resend api error")) {
    return raw;
  }
  if (lower.includes("xsmtpsib-")) {
    return "BREVO_API_KEY starts with 'xsmtpsib-' (SMTP key). In Brevo -> SMTP & API -> API Keys tab, generate an 'xkeysib-' API key and update BREVO_API_KEY.";
  }
  if (lower.includes("unrecognised ip") || lower.includes("ip address")) {
    const ipMatch = raw.match(/\b(?:\d{1,3}\.){3}\d{1,3}\b/);
    const detectedIp = ipMatch ? ` (${ipMatch[0]})` : "";
    return `Brevo blocked server IP${detectedIp}. Disable Authorised IPs in Brevo -> Security -> Authorised IPs, OR set BREVO_SMTP_LOGIN (from Brevo -> SMTP tab) to bypass API IP checks.`;
  }
  if (lower.includes("sender") || lower.includes("valid sender")) {
    return "Sender email (EMAIL_FROM_ADDRESS) is not verified in Brevo -> Senders, Domains & Dedicated IPs -> Senders.";
  }
  if (lower.includes("key not found") || lower.includes("401")) {
    return "Email provider rejected the API key (401 Unauthorized). Check RESEND_API_KEY / BREVO_API_KEY in your environment and redeploy.";
  }
  if (lower.includes("403") || lower.includes("not enabled") || lower.includes("activate")) {
    return "Email provider rejected this request (403 Forbidden). Check domain verification or account activation.";
  }
  if (lower.includes("is missing")) {
    return "Email provider API key is missing in server environment variables.";
  }
  return "Email delivery failed. Check your Resend/Brevo API key and verified sender domain.";
}

function resolveResendFromAddress(): string {
  const configured = (process.env.EMAIL_FROM || "").trim();
  const safeName = serverEnv.emailFromName || brandConfig.name || "NOVEXABOOKS";
  if (
    configured &&
    !/@(gmail|yahoo|outlook|hotmail|live)\.com/i.test(configured)
  ) {
    return configured;
  }
  return `${safeName} <onboarding@resend.dev>`;
}

async function dispatchEmail(params: {
  to: string;
  toName?: string;
  subject: string;
  react: React.ReactElement;
  devMeta?: Record<string, unknown>;
}) {
  const providers = getProviderPriorityOrder();

  if (providers.length === 0) {
    console.info("[DEV EMAIL]", {
      to: params.to,
      subject: params.subject,
      ...params.devMeta,
    });
    return { ok: true, provider: "dev" as const, devLogged: true };
  }

  let lastError: unknown;
  for (const provider of providers) {
    try {
      if (provider === "smtp") {
        const htmlContent = await render(params.react);
        return await sendViaSmtp({
          to: params.to,
          toName: params.toName,
          subject: params.subject,
          htmlContent,
        });
      }

      if (provider === "brevo") {
        const htmlContent = await render(params.react);
        return await sendViaBrevo({
          to: params.to,
          toName: params.toName,
          subject: params.subject,
          htmlContent,
        });
      }

      const resend = new Resend(process.env.RESEND_API_KEY);
      const from = resolveResendFromAddress();
      const result = await resend.emails.send({
        from,
        to: params.to,
        subject: params.subject,
        react: params.react,
      });
      if (result.error) {
        throw new Error(
          `Resend API error (${(result.error as { statusCode?: number }).statusCode ?? 400}): ${result.error.message}`
        );
      }
      return { ok: true, provider: "resend" as const, result };
    } catch (err) {
      lastError = err;
      console.warn(`Email provider '${provider}' failed, trying fallback if configured:`, err);
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("All configured email providers failed");
}

export async function sendOrderConfirmationEmail(params: {
  to: string;
  customerName: string;
  productTitle: string;
  orderNumber: string;
  amountInr: number;
  accessUrl: string;
}) {
  return dispatchEmail({
    to: params.to,
    toName: params.customerName,
    subject: `Your access to ${params.productTitle} (Order #${params.orderNumber})`,
    react: OrderConfirmationEmail({
      brandName: brandConfig.name,
      customerName: params.customerName,
      productTitle: params.productTitle,
      orderNumber: params.orderNumber,
      amountInr: params.amountInr,
      accessUrl: params.accessUrl,
      supportEmail: brandConfig.supportEmail,
    }),
    devMeta: { accessUrl: params.accessUrl },
  });
}

export async function sendAccessResendEmail(params: {
  to: string;
  customerName: string;
  productTitle: string;
  orderNumber: string;
  accessUrl: string;
}) {
  return dispatchEmail({
    to: params.to,
    toName: params.customerName,
    subject: `Your secure reader link — ${params.productTitle}`,
    react: AccessResendEmail({
      brandName: brandConfig.name,
      customerName: params.customerName,
      productTitle: params.productTitle,
      orderNumber: params.orderNumber,
      accessUrl: params.accessUrl,
      supportEmail: brandConfig.supportEmail,
    }),
    devMeta: { accessUrl: params.accessUrl },
  });
}

export async function sendRefundNoticeEmail(params: {
  to: string;
  customerName: string;
  productTitle: string;
  orderNumber: string;
  amountInr: number;
}) {
  return dispatchEmail({
    to: params.to,
    toName: params.customerName,
    subject: `Refund processed — Order #${params.orderNumber}`,
    react: RefundNoticeEmail({
      brandName: brandConfig.name,
      customerName: params.customerName,
      productTitle: params.productTitle,
      orderNumber: params.orderNumber,
      amountInr: params.amountInr,
      supportEmail: brandConfig.supportEmail,
    }),
  });
}

export async function sendAbandonedCheckoutEmail(params: {
  to: string;
  customerName: string;
  productTitle: string;
  checkoutUrl: string;
  couponCode?: string;
}) {
  return dispatchEmail({
    to: params.to,
    toName: params.customerName,
    subject: `Complete your edition of ${params.productTitle}`,
    react: AbandonedCheckoutEmail({
      brandName: brandConfig.name,
      customerName: params.customerName,
      productTitle: params.productTitle,
      checkoutUrl: params.checkoutUrl,
      couponCode: params.couponCode,
      supportEmail: brandConfig.supportEmail,
    }),
    devMeta: { checkoutUrl: params.checkoutUrl },
  });
}

export async function sendWelcomeSubscriberEmail(params: {
  to: string;
  checkoutUrl: string;
  couponCode?: string;
}) {
  const code = params.couponCode || "SOVEREIGN10";
  return dispatchEmail({
    to: params.to,
    subject: `Welcome to ${brandConfig.name} — Your insider code inside`,
    react: WelcomeSubscriberEmail({
      brandName: brandConfig.name,
      checkoutUrl: params.checkoutUrl,
      couponCode: code,
      supportEmail: brandConfig.supportEmail,
    }),
    devMeta: { code },
  });
}

export async function sendPasswordResetEmail(params: {
  to: string;
  customerName: string;
  accountLabel: string;
  resetUrl: string;
}) {
  return dispatchEmail({
    to: params.to,
    toName: params.customerName,
    subject: `Reset your ${brandConfig.name} password (${params.accountLabel})`,
    react: PasswordResetEmail({
      brandName: brandConfig.name,
      customerName: params.customerName,
      accountLabel: params.accountLabel,
      resetUrl: params.resetUrl,
      supportEmail: brandConfig.supportEmail,
    }),
    devMeta: { resetUrl: params.resetUrl, accountLabel: params.accountLabel },
  });
}

export async function sendPasswordChangedEmail(params: {
  to: string;
  customerName: string;
  accountLabel: string;
  loginUrl: string;
}) {
  return dispatchEmail({
    to: params.to,
    toName: params.customerName,
    subject: `Your ${brandConfig.name} password was updated`,
    react: PasswordChangedEmail({
      brandName: brandConfig.name,
      customerName: params.customerName,
      accountLabel: params.accountLabel,
      loginUrl: params.loginUrl,
      supportEmail: brandConfig.supportEmail,
    }),
    devMeta: { accountLabel: params.accountLabel },
  });
}
