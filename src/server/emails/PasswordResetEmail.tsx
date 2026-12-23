import * as React from "react";
import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Section,
  Text,
} from "@react-email/components";

interface PasswordResetProps {
  brandName: string;
  customerName: string;
  accountLabel: string;
  resetUrl: string;
  supportEmail: string;
}

export function PasswordResetEmail({
  brandName,
  customerName,
  accountLabel,
  resetUrl,
  supportEmail,
}: PasswordResetProps) {
  return (
    <Html>
      <Head />
      <Preview>
        Reset your {brandName} ({accountLabel}) password
      </Preview>
      <Body style={main}>
        <Container style={container}>
          <Text style={brandTag}>{brandName.toUpperCase()} SECURITY</Text>
          <Heading style={h1}>Reset Your Password</Heading>
          <Text style={text}>
            Hi {customerName}, we received a request to reset the password for
            your <strong>{accountLabel}</strong> on {brandName}.
          </Text>
          <Section style={ctaWrap}>
            <Button style={button} href={resetUrl}>
              Set New Password
            </Button>
          </Section>
          <Text style={muted}>
            Click the button above to choose a new password and access your
            account immediately. If you did not request a password reset, you can
            safely ignore this email — your existing password will stay active.
          </Text>
          <Hr style={hr} />
          <Text style={footer}>
            Need help? Reply to {supportEmail} • © {brandName}
          </Text>
        </Container>
      </Body>
    </Html>
  );
}

const main = {
  backgroundColor: "#0A0A0D",
  fontFamily: "'Helvetica Neue', Arial, sans-serif",
  padding: "32px 16px",
};
const container = {
  backgroundColor: "#121217",
  border: "1px solid #2A2518",
  borderRadius: "12px",
  maxWidth: "560px",
  margin: "0 auto",
  padding: "32px",
};
const brandTag = {
  color: "#D4AF37",
  fontSize: "12px",
  letterSpacing: "3px",
  fontWeight: "700",
  margin: "0 0 12px",
};
const h1 = { color: "#FAF8F2", fontSize: "22px", margin: "0 0 14px" };
const text = { color: "#D4D4D8", fontSize: "15px", lineHeight: "1.6" };
const ctaWrap = { textAlign: "center" as const, margin: "26px 0" };
const button = {
  backgroundColor: "#D4AF37",
  color: "#0A0A0D",
  fontWeight: "700",
  fontSize: "15px",
  padding: "14px 28px",
  borderRadius: "8px",
  textDecoration: "none",
  display: "inline-block",
};
const muted = { color: "#A1A1AA", fontSize: "13px", lineHeight: "1.5" };
const hr = { borderColor: "#27272A", margin: "24px 0" };
const footer = { color: "#71717A", fontSize: "12px" };
