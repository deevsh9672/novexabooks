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

interface AbandonedCheckoutProps {
  brandName: string;
  customerName: string;
  productTitle: string;
  checkoutUrl: string;
  couponCode?: string;
  supportEmail: string;
}

export function AbandonedCheckoutEmail({
  brandName,
  customerName,
  productTitle,
  checkoutUrl,
  couponCode = "SOVEREIGN10",
  supportEmail,
}: AbandonedCheckoutProps) {
  return (
    <Html>
      <Head />
      <Preview>Complete your edition of {productTitle}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Text style={brandTag}>{brandName.toUpperCase()} PRESS</Text>
          <Heading style={h1}>Still thinking it over, {customerName}?</Heading>
          <Text style={text}>
            You started your order for <strong>{productTitle}</strong> a short
            while ago, but the payment did not finish.
          </Text>
          <Text style={text}>
            Your instant reader access and bonus video vault are waiting. Use
            code <strong style={{ color: "#F3D97E" }}>{couponCode}</strong> at
            checkout for 10% off today.
          </Text>
          <Section style={ctaWrap}>
            <Button style={button} href={checkoutUrl}>
              Complete My Order
            </Button>
          </Section>
          <Hr style={hr} />
          <Text style={footer}>
            Need UPI/Card assistance? Email {supportEmail} • © {brandName}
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
const hr = { borderColor: "#27272A", margin: "24px 0" };
const footer = { color: "#71717A", fontSize: "12px" };
