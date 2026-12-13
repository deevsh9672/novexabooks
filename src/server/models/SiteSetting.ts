import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface ISiteSetting extends Document {
  key: string;
  brandName: string;
  announcementBar: string;
  announcementBarHi: string;
  heroTitle: string;
  heroTitleHi: string;
  heroSubtitle: string;
  heroSubtitleHi: string;
  featuredProductId?: Types.ObjectId;
  showShop: boolean;
  showBundles: boolean;
  enableStartWorkingModule: boolean;
  socialLinks: {
    instagram?: string;
    youtube?: string;
    twitter?: string;
    linkedin?: string;
  };
  seo: {
    title?: string;
    description?: string;
    ogImage?: string;
  };
  updatedAt: Date;
}

const SiteSettingSchema = new Schema<ISiteSetting>(
  {
    key: { type: String, default: "default", unique: true },
    brandName: { type: String, default: "NOVEXABOOKS" },
    announcementBar: {
      type: String,
      default: "NOVEXABOOKS EDITION: Read 3 Pages Free • Unlock Full 22-Page Book & Video Vault • Code SOVEREIGN10",
    },
    announcementBarHi: {
      type: String,
      default: "लॉन्च एडिशन: तुरंत सुरक्षित एक्सेस + बोनस वीडियो वॉल्ट शामिल • कोड SOVEREIGN10 उपयोग करें",
    },
    heroTitle: {
      type: String,
      default: "Stop Trading Hours for Rupees. Build Sovereign Wealth.",
    },
    heroTitleHi: {
      type: String,
      default: "घंटों के बदले पैसे कमाना बंद करें। अपनी संप्रभु संपत्ति बनाएं।",
    },
    heroSubtitle: {
      type: String,
      default:
        "The unfiltered Indian playbook on high-leverage skills, asymmetrical income systems, and compounding capital from zero to ₹1 Crore+.",
    },
    heroSubtitleHi: {
      type: String,
      default:
        "हाई-लेवरेज स्किल्स, स्केलेबल इनकम सिस्टम और शून्य से ₹1 करोड़+ तक पूंजी निर्माण की स्पष्ट भारतीय मार्गदर्शिका।",
    },
    featuredProductId: { type: Schema.Types.ObjectId, ref: "Product" },
    showShop: { type: Boolean, default: false },
    showBundles: { type: Boolean, default: false },
    enableStartWorkingModule: { type: Boolean, default: false },
    socialLinks: {
      instagram: { type: String, default: "https://instagram.com" },
      youtube: { type: String, default: "https://youtube.com" },
      twitter: { type: String, default: "https://x.com" },
      linkedin: { type: String, default: "https://linkedin.com" },
    },
    seo: {
      title: {
        type: String,
        default: "The Sovereign Playbook — Build High-Leverage Income in India",
      },
      description: {
        type: String,
        default:
          "Read the definitive Indian blueprint on high-leverage income, capital allocation, and digital execution. Instant access via UPI, Cards & NetBanking.",
      },
      ogImage: { type: String, default: "/images/book-cover.svg" },
    },
  },
  { timestamps: true }
);

export const SiteSetting: Model<ISiteSetting> =
  mongoose.models.SiteSetting ||
  mongoose.model<ISiteSetting>("SiteSetting", SiteSettingSchema);
