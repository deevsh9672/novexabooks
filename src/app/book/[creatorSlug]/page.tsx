import type { Metadata } from "next";
import { getPublicSiteData } from "@/server/services/settings.service";
import { resolveActiveEligibleCreatorBySlug } from "@/server/services/creator.service";
import { CreatorBookClient } from "@/components/CreatorBookClient";
import { brandConfig } from "@/config/brand";

export const dynamic = "force-dynamic";

function normalizePlatform(
  raw?: string
): "instagram" | "facebook" | "youtube" | "direct" {
  const v = (raw || "").trim().toLowerCase();
  if (v === "instagram" || v === "ig") return "instagram";
  if (v === "facebook" || v === "fb") return "facebook";
  if (v === "youtube" || v === "yt") return "youtube";
  return "direct";
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ creatorSlug: string }>;
}): Promise<Metadata> {
  const { creatorSlug } = await params;
  return {
    title: `${brandConfig.name} — Recommended by @${creatorSlug}`,
    description:
      "Unlock the 16-page Novexabooks Digital Playbook in Hindi, English & regional languages for ₹159 (incl. GST).",
  };
}

export default async function CreatorBookPage({
  params,
  searchParams,
}: {
  params: Promise<{ creatorSlug: string }>;
  searchParams: Promise<{ src?: string; utm_source?: string }>;
}) {
  const { creatorSlug } = await params;
  const query = await searchParams;
  const sourcePlatform = normalizePlatform(query.src || query.utm_source);

  const [siteData, creator] = await Promise.all([
    getPublicSiteData().catch(() => null),
    resolveActiveEligibleCreatorBySlug(creatorSlug).catch(() => null),
  ]);

  const product = siteData?.featuredProduct || {
    _id: "000000000000000000000000",
    type: "ebook" as const,
    title: "The Novexabooks Playbook",
    titleHi: "द नोवेक्साबुक्स प्लेबुक",
    slug: "the-novexabooks-playbook",
    subtitle:
      "16-Page Master Edition: Network Business & Success Guide (Multi-Language)",
    description:
      "Read 3 pages free, then unlock all 16 pages + bonus video vault.",
    coverImage: "/images/book-cover.svg",
    price: 159,
    compareAtPrice: 999,
    totalPages: 16,
  };

  return (
    <CreatorBookClient
      product={{
        _id: String(product._id),
        title: product.title,
        titleHi: product.titleHi,
        subtitle: product.subtitle,
        description: product.description,
        coverImage: product.coverImage || "/images/book-cover.svg",
        price: product.price || 159,
        compareAtPrice: product.compareAtPrice || 999,
        totalPages: product.totalPages || 16,
      }}
      creatorSlug={creatorSlug.toLowerCase()}
      creatorName={creator?.name}
      creatorEligible={Boolean(creator)}
      sourcePlatform={sourcePlatform}
    />
  );
}
