import type * as React from "react";
import { render } from "@react-email/components";
import { Resend } from "resend";
import { brandConfig } from "@/config/brand";
import { serverEnv } from "../lib/env";
import { OrderConfirmationEmail } from "../emails/OrderConfirmationEmail";
import { AccessResendEmail } from "../emails/AccessResendEmail";
import { RefundNoticeEmail } from "../emails/RefundNoticeEmail";
import { AbandonedCheckoutEmail } from "../emails/AbandonedCheckoutEmail";
import { WelcomeSubscriberEmail } from "../emails/WelcomeSubscriberEmail";

export function isBrevoConfigured(): boolean {
  const key = serverEnv.brevoApiKey;
  return Boolean(key && !key.includes("xxxx"));
}

export function isResendConfigured(): boolean {
  const key = process.env.RESEND_API_KEY || "";
  return Boolean(key && !key.includes("xxxx"));
}

export function resolveEmailProvider(): "brevo" | "resend" | "dev" {
  if (serverEnv.emailProvider === "brevo" && isBrevoConfigured()) {
    return "brevo";
  }
  if (serverEnv.emailProvider === "resend" && isResendConfigured()) {
    return "resend";
  }
  if (isBrevoConfigured()) return "brevo";
  if (isResendConfigured()) return "resend";
  return "dev";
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

async function dispatchEmail(params: {
  to: string;
  toName?: string;
  subject: string;
  react: React.ReactElement;
  devMeta?: Record<string, unknown>;
}) {
  const provider = resolveEmailProvider();

  if (provider === "dev") {
    console.info("[DEV EMAIL]", {
      to: params.to,
      subject: params.subject,
      ...params.devMeta,
    });
    return { ok: true, provider: "dev" as const, devLogged: true };
  }

  if (provider === "brevo") {
    const htmlContent = await render(params.react);
    return sendViaBrevo({
      to: params.to,
      toName: params.toName,
      subject: params.subject,
      htmlContent,
    });
  }

  const resend = new Resend(process.env.RESEND_API_KEY);
  const from =
    process.env.EMAIL_FROM ||
    `${serverEnv.emailFromName} <${serverEnv.emailFromAddress}>`;

  const result = await resend.emails.send({
    from,
    to: params.to,
    subject: params.subject,
    react: params.react,
  });
  return { ok: true, provider: "resend" as const, result };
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
