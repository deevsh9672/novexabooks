import type { Metadata, Viewport } from "next";
import {
  Cormorant_Garamond,
  Plus_Jakarta_Sans,
  Noto_Sans_Devanagari,
} from "next/font/google";
import "./globals.css";
import { ThemeLangProvider } from "@/components/providers/ThemeLangProvider";
import { AnalyticsScripts } from "@/components/AnalyticsScripts";
import { brandConfig } from "@/config/brand";

const displayFont = Cormorant_Garamond({
  subsets: ["latin"],
  weight: ["600", "700"],
  variable: "--font-display",
  display: "swap",
});

const sansFont = Plus_Jakarta_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-sans",
  display: "swap",
});

const hindiFont = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: ["400", "600", "700"],
  variable: "--font-hindi",
  display: "swap",
});

export const viewport: Viewport = {
  themeColor: "#0A0A0D",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(brandConfig.siteUrl),
  title: {
    default: `${brandConfig.name} — The Sovereign Playbook`,
    template: `%s | ${brandConfig.name}`,
  },
  description:
    "The definitive Indian blueprint on high-leverage skills, digital assets, and compounding capital. Instant secure browser reader + bonus video vault.",
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: brandConfig.siteUrl,
    siteName: brandConfig.name,
    title: `${brandConfig.name} — The Sovereign Playbook`,
    description:
      "Stop trading hours for rupees. Build sovereign wealth with India's premier high-leverage e-book.",
    images: [{ url: "/images/book-cover.svg", width: 600, height: 840 }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${brandConfig.name} — The Sovereign Playbook`,
    description:
      "India's premier blueprint on high-leverage income systems and capital allocation.",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`dark ${displayFont.variable} ${sansFont.variable} ${hindiFont.variable}`}
      suppressHydrationWarning
    >
      <body className="font-sans antialiased selection:bg-gold/30 selection:text-gold-light">
        <ThemeLangProvider>{children}</ThemeLangProvider>
        <AnalyticsScripts />
      </body>
    </html>
  );
}
