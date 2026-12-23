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

interface OrderConfirmationProps {
  brandName: string;
  customerName: string;
  productTitle: string;
  orderNumber: string;
  amountInr: number;
  accessUrl: string;
  supportEmail: string;
}

export function OrderConfirmationEmail({
  brandName,
  customerName,
  productTitle,
  orderNumber,
  amountInr,
  accessUrl,
  supportEmail,
}: OrderConfirmationProps) {
  return (
    <Html>
      <Head />
      <Preview>
        Your access to {productTitle} is live (Order #{orderNumber})
      </Preview>
      <Body style={main}>
        <Container style={container}>
          <Text style={brandTag}>{brandName.toUpperCase()} PRESS</Text>
          <Heading style={h1}>Welcome inside, {customerName}.</Heading>
          <Text style={text}>
            Your payment of <strong>₹{amountInr.toLocaleString("en-IN")}</strong>{" "}
            for <strong>{productTitle}</strong> is confirmed.
          </Text>
          <Section style={metaBox}>
            <Text style={metaLine}>Order ID: #{orderNumber}</Text>
            <Text style={metaLine}>
              Format: Secure In-Browser Reader + Bonus Video Vault
            </Text>
          </Section>
          <Section style={ctaWrap}>
            <Button style={button} href={accessUrl}>
              Open My Book Now
            </Button>
          </Section>
          <Text style={muted}>
            Click above to open your book immediately and set your personal
            password for future Email + Password sign-ins. Your private link
            works on up to 3 devices and carries your personal watermark.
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
const h1 = {
  color: "#FAF8F2",
  fontSize: "24px",
  lineHeight: "1.3",
  margin: "0 0 16px",
};
const text = { color: "#D4D4D8", fontSize: "15px", lineHeight: "1.6" };
const metaBox = {
  backgroundColor: "#18181F",
  borderRadius: "8px",
  padding: "14px 18px",
  margin: "20px 0",
};
const metaLine = { color: "#F3D97E", fontSize: "13px", margin: "4px 0" };
const ctaWrap = { textAlign: "center" as const, margin: "28px 0" };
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
