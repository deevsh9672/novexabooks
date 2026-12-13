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

interface AccessResendProps {
  brandName: string;
  customerName: string;
  productTitle: string;
  orderNumber: string;
  accessUrl: string;
  supportEmail: string;
}

export function AccessResendEmail({
  brandName,
  customerName,
  productTitle,
  orderNumber,
  accessUrl,
  supportEmail,
}: AccessResendProps) {
  return (
    <Html>
      <Head />
      <Preview>Your secure reading link for {productTitle}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Text style={brandTag}>{brandName.toUpperCase()} ACCESS</Text>
          <Heading style={h1}>Your Private Reader Link</Heading>
          <Text style={text}>
            Hi {customerName}, here is your refreshed access link for{" "}
            <strong>{productTitle}</strong> (Order #{orderNumber}).
          </Text>
          <Section style={ctaWrap}>
            <Button style={button} href={accessUrl}>
              Resume Reading
            </Button>
          </Section>
          <Text style={muted}>
            If you did not request this link, you can safely ignore this email.
            Only verified devices up to your order limit can view your edition.
          </Text>
          <Hr style={hr} />
          <Text style={footer}>
            Support: {supportEmail} • © {brandName}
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
