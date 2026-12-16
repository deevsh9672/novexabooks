import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { ThemeLangProvider } from "@/components/providers/ThemeLangProvider";
import { AnalyticsScripts } from "@/components/AnalyticsScripts";
import { brandConfig } from "@/config/brand";

const displayFont = localFont({
  src: [
    {
      path: "../../public/fonts/cormorant-garamond-600.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../public/fonts/cormorant-garamond-700.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-display",
  display: "swap",
  fallback: ["Georgia", "serif"],
});

const sansFont = localFont({
  src: [
    {
      path: "../../public/fonts/plus-jakarta-sans-400.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/plus-jakarta-sans-500.woff2",
      weight: "500",
      style: "normal",
    },
    {
      path: "../../public/fonts/plus-jakarta-sans-600.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../public/fonts/plus-jakarta-sans-700.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-sans",
  display: "swap",
  fallback: ["system-ui", "sans-serif"],
});

const hindiFont = localFont({
  src: [
    {
      path: "../../public/fonts/noto-sans-devanagari-400.woff2",
      weight: "400",
      style: "normal",
    },
    {
      path: "../../public/fonts/noto-sans-devanagari-600.woff2",
      weight: "600",
      style: "normal",
    },
    {
      path: "../../public/fonts/noto-sans-devanagari-700.woff2",
      weight: "700",
      style: "normal",
    },
  ],
  variable: "--font-hindi",
  display: "swap",
  fallback: ["Nirmala UI", "Kohinoor Devanagari", "Mangal", "sans-serif"],
});

export const viewport: Viewport = {
  themeColor: "#0A0A0D",
  width: "device-width",
  initialScale: 1,
};

export const metadata: Metadata = {
  metadataBase: new URL(brandConfig.siteUrl),
  title: {
    default: `${brandConfig.name} — The Novexabooks Playbook`,
    template: `%s | ${brandConfig.name}`,
  },
  description:
    "The definitive Indian blueprint on high-leverage skills, digital assets, and compounding capital. Instant secure browser reader + bonus video vault.",
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: brandConfig.siteUrl,
    siteName: brandConfig.name,
    title: `${brandConfig.name} — The Novexabooks Playbook`,
    description:
      "Stop trading hours for rupees. Build Novexabooks wealth with India's premier high-leverage e-book.",
    images: [{ url: "/images/book-cover.svg", width: 600, height: 840 }],
  },
  twitter: {
    card: "summary_large_image",
    title: `${brandConfig.name} — The Novexabooks Playbook`,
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
