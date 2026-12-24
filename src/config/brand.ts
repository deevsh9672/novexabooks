export const brandConfig = {
  name: process.env.NEXT_PUBLIC_BRAND_NAME || "NOVEXABOOKS",
  domain: process.env.NEXT_PUBLIC_BRAND_DOMAIN || "novexabooks.com",
  siteUrl: process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
  supportEmail:
    process.env.NEXT_PUBLIC_SUPPORT_EMAIL || "support@novexabooks.com",
  colors: {
    primary: process.env.NEXT_PUBLIC_PRIMARY_HEX || "#0A0A0D",
    accent: process.env.NEXT_PUBLIC_ACCENT_HEX || "#D4AF37",
  },
  currency: {
    code: "INR",
    symbol: "₹",
  },
  author: {
    name: "Azeem ji",
    avatar: "/images/founder-novexabooks-emblem.jpg",
    title: "Founder, Novexabooks • Capital & Partner Growth Strategist",
    titleHi: "संस्थापक, Novexabooks • पूंजी और पार्टनर ग्रोथ रणनीतिकार",
  },
} as const;
