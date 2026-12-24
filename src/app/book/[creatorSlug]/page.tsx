import type { Metadata } from "next";
import { resolveActiveEligibleCreatorBySlug } from "@/server/services/creator.service";
import { getLandingPageProps } from "@/server/services/landing-data.service";
import { LandingInteractive } from "@/components/LandingInteractive";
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
      "Unlock the 16-page Novexabooks Digital Playbook + 2 Bonus Videos in Hindi, English & regional languages for ₹159 (incl. GST).",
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

  const [landingProps, creator] = await Promise.all([
    getLandingPageProps(),
    resolveActiveEligibleCreatorBySlug(creatorSlug).catch(() => null),
  ]);

  return (
    <LandingInteractive
      settings={landingProps.settings}
      product={landingProps.product}
      reviews={landingProps.reviews}
      previewPlayback={landingProps.previewPlayback}
      secondaryPlayback={landingProps.secondaryPlayback}
      referral={{
        creatorSlug: creatorSlug.toLowerCase(),
        creatorName: creator?.name,
        creatorEligible: Boolean(creator),
        sourcePlatform,
      }}
    />
  );
}
