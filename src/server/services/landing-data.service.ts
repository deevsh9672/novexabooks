import { getPublicSiteData } from "./settings.service";
import { resolveVideoPlayback } from "./cloudinary.service";
import { brandConfig } from "@/config/brand";

/**
 * Loads the shared Homepage dataset (settings, featured product, reviews,
 * and signed/public video descriptors) so `/` and `/book/[creatorSlug]`
 * render identical full-feature content without drift.
 */
export async function getLandingPageProps() {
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
    subtitle:
      "16-Page Master Edition: Network Business & Success Guide (Multi-Language)",
    description:
      "Read 3 pages free, then unlock all 16 pages + bonus video vault.",
    coverImage: "/images/book-cover.svg",
    price: 159,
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

  return {
    settings,
    product,
    reviews,
    previewPlayback,
    secondaryPlayback,
  };
}
