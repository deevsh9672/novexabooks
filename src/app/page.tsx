import type { Metadata } from "next";
import { getPublicSiteData } from "@/server/services/settings.service";
import { resolveVideoPlayback } from "@/server/services/cloudinary.service";
import { LandingInteractive } from "@/components/LandingInteractive";
import { brandConfig } from "@/config/brand";

// ISR: Statically cached & revalidated every 1 hour (or on-demand when admin edits)
export const revalidate = 3600;

export async function generateMetadata(): Promise<Metadata> {
  try {
    const { settings } = await getPublicSiteData();
    return {
      title: settings?.seo?.title || `${brandConfig.name} — The Novexabooks Playbook`,
      description:
        settings?.seo?.description ||
        "The unfiltered Indian playbook on high-leverage income systems and compounding capital.",
    };
  } catch {
    return {
      title: `${brandConfig.name} — The Novexabooks Playbook`,
    };
  }
}

export default async function HomePage() {
  // Fallback data allows `next build` to succeed cleanly even before MongoDB is seeded
  let data: Awaited<ReturnType<typeof getPublicSiteData>> | null = null;
  try {
    data = await getPublicSiteData();
  } catch {
    data = null;
  }

  const settings = data?.settings || {
    brandName: brandConfig.name,
    announcementBar:
      "LAUNCH EDITION: Instant Secure Access + Bonus Video Vault • Use code SOVEREIGN10",
    announcementBarHi:
      "लॉन्च एडिशन: तुरंत सुरक्षित एक्सेस + बोनस वीडियो वॉल्ट • कोड SOVEREIGN10 उपयोग करें",
    heroTitle: "Stop Trading Hours for Rupees. Build Novexabooks Wealth.",
    heroTitleHi:
      "घंटों के बदले पैसे कमाना बंद करें। अपनी संप्रभु संपत्ति बनाएं।",
    heroSubtitle:
      "The unfiltered Indian playbook on high-leverage skills, asymmetrical income systems, and compounding capital from zero to ₹1 Crore+.",
    heroSubtitleHi:
      "हाई-लेवरेज स्किल्स, स्केलेबल इनकम सिस्टम और शून्य से ₹1 करोड़+ तक पूंजी निर्माण की स्पष्ट भारतीय मार्गदर्शिका।",
    showShop: false,
    enableStartWorkingModule: false,
    socialLinks: {},
  };

  const product = data?.featuredProduct || {
    _id: "000000000000000000000000",
    type: "ebook" as const,
    title: "The Novexabooks Playbook",
    titleHi: "द नोवेक्साबुक्स प्लेबुक",
    slug: "the-novexabooks-playbook",
    subtitle: "16-Page Master Edition: Network Business & Success Guide (Multi-Language)",
    description: "Read 3 pages free, then unlock all 16 pages + bonus video vault.",
    coverImage: "/images/book-cover.svg",
    price: 116.82,
    compareAtPrice: 999,
    totalPages: 16,
    previewVideoId: "",
    secondaryVideoId: "",
  };

  const reviews = data?.reviews || [];
  const previewPlayback = product.previewVideoId
    ? resolveVideoPlayback(product.previewVideoId, 3600)
    : null;
  const secondaryPlayback = product.secondaryVideoId
    ? resolveVideoPlayback(product.secondaryVideoId, 3600)
    : null;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.title,
    description: product.description,
    image: `${brandConfig.siteUrl}${product.coverImage}`,
    brand: {
      "@type": "Brand",
      name: settings.brandName || brandConfig.name,
    },
    offers: {
      "@type": "Offer",
      priceCurrency: "INR",
      price: product.price,
      availability: "https://schema.org/InStock",
      url: brandConfig.siteUrl,
    },
    aggregateRating:
      reviews.length > 0
        ? {
            "@type": "AggregateRating",
            ratingValue: (
              reviews.reduce((sum: number, r: { rating: number }) => sum + r.rating, 0) /
              reviews.length
            ).toFixed(1),
            reviewCount: reviews.length,
          }
        : undefined,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <LandingInteractive
        settings={settings}
        product={product}
        reviews={reviews}
        previewPlayback={previewPlayback}
        secondaryPlayback={secondaryPlayback}
      />
    </>
  );
}
