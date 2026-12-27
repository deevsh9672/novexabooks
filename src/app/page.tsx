import type { Metadata } from "next";
import { getPublicSiteData } from "@/server/services/settings.service";
import { getLandingPageProps } from "@/server/services/landing-data.service";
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
  const { settings, product, reviews, previewPlayback, secondaryPlayback } =
    await getLandingPageProps();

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
              reviews.reduce(
                (sum: number, r: { rating: number }) => sum + r.rating,
                0
              ) / reviews.length
            ).toFixed(1),
            reviewCount: reviews.length,
          }
        : undefined,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c"),
        }}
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
