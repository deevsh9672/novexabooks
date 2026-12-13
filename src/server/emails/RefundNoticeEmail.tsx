import * as React from "react";
import {
  Body,
  Container,
  Head,
  Heading,
  Hr,
  Html,
  Preview,
  Text,
} from "@react-email/components";

interface RefundNoticeProps {
  brandName: string;
  customerName: string;
  productTitle: string;
  orderNumber: string;
  amountInr: number;
  supportEmail: string;
}

export function RefundNoticeEmail({
  brandName,
  customerName,
  productTitle,
  orderNumber,
  amountInr,
  supportEmail,
}: RefundNoticeProps) {
  return (
    <Html>
      <Head />
      <Preview>Refund processed for Order #{orderNumber}</Preview>
      <Body style={main}>
        <Container style={container}>
          <Text style={brandTag}>{brandName.toUpperCase()} BILLING</Text>
          <Heading style={h1}>Refund Confirmation</Heading>
          <Text style={text}>
            Hi {customerName}, your refund of{" "}
            <strong>₹{amountInr.toLocaleString("en-IN")}</strong> for{" "}
            <strong>{productTitle}</strong> (Order #{orderNumber}) has been
            processed.
          </Text>
          <Text style={muted}>
            Depending on your bank or UPI provider, funds typically reflect
            within 5–7 business days. As part of this refund, reader access for
            this order has been deactivated.
          </Text>
          <Hr style={hr} />
          <Text style={footer}>
            Questions? Write to {supportEmail} • © {brandName}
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
  border: "1px solid #27272A",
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
const muted = { color: "#A1A1AA", fontSize: "13px", lineHeight: "1.5" };
const hr = { borderColor: "#27272A", margin: "24px 0" };
const footer = { color: "#71717A", fontSize: "12px" };
