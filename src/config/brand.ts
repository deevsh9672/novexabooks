export const brandConfig = {
  name: process.env.NEXT_PUBLIC_BRAND_NAME || "SOVEREIGN",
  domain: process.env.NEXT_PUBLIC_BRAND_DOMAIN || "sovereignpress.in",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  supportEmail:
    process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@sovereignpress.in",
  colors: {
    primary: process.env.NEXT_PUBLIC_PRIMARY_HEX || "#0A0A0D",
    accent: process.env.NEXT_PUBLIC_ACCENT_HEX || "#D4AF37",
  },
  currency: {
    code: "INR",
    symbol: "₹",
  },
  author: {
    name: "Aarav Malhotra",
    title: "Founder, Sovereign Press • Capital & Leverage Strategist",
    titleHi: "संस्थापक, सॉवरेन प्रेस • पूंजी और लेवरेज रणनीतिकार",
  },
} as const;
