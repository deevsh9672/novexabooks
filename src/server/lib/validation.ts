import { z } from "zod";

export const checkoutSchema = z.object({
  productId: z.string().min(1, "Product is required"),
  name: z
    .string()
    .trim()
    .min(2, "Please enter your full name")
    .max(100, "Name is too long"),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .max(160)
    .transform((v) => v.toLowerCase()),
  phone: z
    .string()
    .trim()
    .regex(
      /^(\+?\d{1,3}[\s-]?)?[6-9]\d{9}$|^\+?\d{10,15}$/,
      "Please enter a valid 10-digit Indian mobile number"
    ),
  couponCode: z
    .string()
    .trim()
    .max(40)
    .optional()
    .transform((v) => (v ? v.toUpperCase() : undefined)),
  checkoutMode: z.enum(["standard", "payment_link", "upi_qr"]).optional(),
  creatorSlug: z
    .string()
    .trim()
    .max(80)
    .regex(/^[a-z0-9_-]+$/i, "Invalid creator slug")
    .optional()
    .transform((v) => (v ? v.toLowerCase() : undefined)),
  sourcePlatform: z
    .enum(["instagram", "facebook", "youtube", "direct"])
    .optional(),
});

export const validateCouponSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2, "Enter a coupon code")
    .max(40)
    .transform((v) => v.toUpperCase()),
  productId: z.string().min(1),
});

export const resendAccessSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .transform((v) => v.toLowerCase()),
  mode: z.enum(["magic", "forgot_password"]).default("magic"),
});

export const creatorForgotPasswordSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .transform((v) => v.toLowerCase()),
});

export const creatorResetPasswordSchema = z.object({
  token: z.string().min(16, "Reset link is invalid or expired"),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(100, "Password is too long"),
});

export const creatorChangePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Current password is required"),
  newPassword: z
    .string()
    .min(6, "New password must be at least 6 characters")
    .max(100, "Password is too long"),
});

export const subscriberSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .transform((v) => v.toLowerCase()),
  source: z
    .enum(["exit-intent", "footer", "lead-magnet", "checkout"])
    .default("footer"),
});

export const reviewSubmitSchema = z.object({
  productId: z.string().min(1),
  name: z.string().trim().min(2).max(80),
  city: z.string().trim().max(60).optional(),
  rating: z.number().int().min(1).max(5),
  text: z.string().trim().min(10, "Review must be at least 10 characters").max(600),
});

export const readerProgressSchema = z.object({
  lastPage: z.number().int().min(1).max(2000),
});

export const adminLoginSchema = z.object({
  email: z
    .string()
    .trim()
    .email()
    .transform((v) => v.toLowerCase()),
  password: z.string().min(4),
});

export const customerLoginSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .transform((v) => v.toLowerCase()),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const setPasswordSchema = z.object({
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(100, "Password is too long"),
});

export const agentLeadSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Please enter your full name")
    .max(100),
  aadhaarNumber: z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s-]/g, ""))
    .refine((v) => /^\d{12}$/.test(v), "Enter a valid 12-digit Aadhaar number"),
  phone: z
    .string()
    .trim()
    .regex(
      /^(\+?\d{1,3}[\s-]?)?[6-9]\d{9}$|^\+?\d{10,15}$/,
      "Please enter a valid 10-digit mobile number"
    ),
  city: z.string().trim().max(60).optional(),
});

export const productUpsertSchema = z.object({
  type: z.enum(["ebook", "video", "course"]).default("ebook"),
  title: z.string().trim().min(2).max(160),
  titleHi: z.string().trim().max(200).optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/, "Slug must be lowercase alphanumeric with hyphens"),
  subtitle: z.string().trim().max(260).optional(),
  subtitleHi: z.string().trim().max(300).optional(),
  description: z.string().trim().min(10).max(5000),
  descriptionHi: z.string().trim().max(5000).optional(),
  coverImage: z.string().trim().min(1),
  price: z.coerce.number().min(1).max(1000000),
  compareAtPrice: z.coerce.number().min(0).max(1000000).optional(),
  fileKey: z.string().trim().default(""),
  pagesPrefix: z.string().trim().optional(),
  totalPages: z.coerce.number().int().min(1).max(2000).default(22),
  freePreviewPages: z.coerce.number().int().min(1).max(20).default(3),
  previewVideoId: z.string().trim().optional(),
  secondaryVideoId: z.string().trim().optional(),
  bonusVideoIds: z.array(z.string().trim()).optional(),
  language: z.enum(["en", "hi", "bilingual"]).default("bilingual"),
  published: z.boolean().default(true),
  featured: z.boolean().default(false),
});

export const couponCreateSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(32)
    .transform((v) => v.toUpperCase()),
  type: z.enum(["percent", "flat"]),
  value: z.coerce.number().min(1),
  expiry: z.string().optional(),
  usageLimit: z.coerce.number().int().min(1).max(100000).default(500),
  active: z.boolean().default(true),
});

export const siteSettingSchema = z.object({
  brandName: z.string().trim().min(1).max(80),
  announcementBar: z.string().trim().max(240).optional(),
  announcementBarHi: z.string().trim().max(280).optional(),
  heroTitle: z.string().trim().min(2).max(200),
  heroTitleHi: z.string().trim().max(240).optional(),
  heroSubtitle: z.string().trim().max(400),
  heroSubtitleHi: z.string().trim().max(450).optional(),
  showShop: z.boolean().default(false),
  showBundles: z.boolean().default(false),
  enableStartWorkingModule: z.boolean().default(false),
  socialLinks: z
    .object({
      instagram: z.string().optional(),
      youtube: z.string().optional(),
      twitter: z.string().optional(),
      linkedin: z.string().optional(),
    })
    .optional(),
  seo: z
    .object({
      title: z.string().optional(),
      description: z.string().optional(),
      ogImage: z.string().optional(),
    })
    .optional(),
});

export const creatorRegisterSchema = z.object({
  name: z.string().trim().min(2, "Please enter your full name").max(100),
  phone: z
    .string()
    .trim()
    .regex(
      /^(\+?\d{1,3}[\s-]?)?[6-9]\d{9}$|^\+?\d{10,15}$/,
      "Please enter a valid 10-digit mobile number"
    ),
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .max(160)
    .transform((v) => v.toLowerCase()),
  password: z
    .string()
    .min(6, "Password must be at least 6 characters")
    .max(100, "Password is too long"),
});

export const creatorLoginSchema = z.object({
  email: z
    .string()
    .trim()
    .email("Please enter a valid email address")
    .transform((v) => v.toLowerCase()),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const creatorSocialLinkSchema = z.object({
  platform: z.enum(["instagram", "facebook", "youtube"]),
  handle: z.string().trim().min(2, "Enter your handle or channel name").max(100),
  profileUrl: z
    .string()
    .trim()
    .url("Please enter a valid full profile/channel URL (https://...)")
    .max(300),
  followersCount: z.coerce.number().int().min(0).max(500000000).default(0),
});

export const creatorCommentSettingsSchema = z.object({
  keywords: z
    .array(
      z
        .string()
        .trim()
        .min(1)
        .max(30)
        .refine(
          (s) => !/[#%&*:<>?]/.test(s),
          "Trigger word cannot contain # % & * : < > ?"
        )
        .transform((s) => s.toUpperCase())
    )
    .min(1, "Select at least one trigger keyword")
    .max(30),
  dmMessageTemplate: z.string().trim().min(5).max(500),
  youtubeReplyTemplate: z.string().trim().min(5).max(500),
  defaultCommentReply: z.string().trim().max(300).optional(),
  selectedReelId: z.string().trim().max(120).optional(),
  selectedReelUrl: z.string().trim().max(350).optional(),
  selectedProductId: z.string().trim().max(120).optional(),
  instagramEnabled: z.boolean().default(true),
  facebookEnabled: z.boolean().default(true),
  youtubeEnabled: z.boolean().default(true),
});

export const creatorWithdrawalSchema = z.object({
  amountInr: z.coerce.number().min(1, "Enter withdrawal amount"),
  method: z.enum(["upi", "bank"]),
  upiId: z.string().trim().max(120).optional(),
  accountHolderName: z.string().trim().max(120).optional(),
  bankName: z.string().trim().max(120).optional(),
  accountNumber: z.string().trim().max(40).optional(),
  ifscCode: z
    .string()
    .trim()
    .max(20)
    .optional()
    .transform((v) => (v ? v.toUpperCase() : undefined)),
});

export const claimSessionSchema = z.object({
  gatewayOrderId: z.string().trim().min(4).max(120).optional(),
  razorpayOrderId: z.string().trim().min(4).max(120).optional(),
});

export const activateAccessSchema = z.object({
  token: z.string().trim().min(8).max(256),
  evictOldest: z.boolean().optional(),
});

export const creatorTrackSchema = z.object({
  creatorSlug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9_-]+$/i, "Invalid creator slug")
    .transform((v) => v.toLowerCase()),
  src: z
    .string()
    .trim()
    .max(40)
    .optional()
    .transform((v) => (v ? v.toLowerCase() : "direct")),
});

export const creatorCommentTestSchema = z.object({
  platform: z.enum(["instagram", "facebook", "youtube"]).default("instagram"),
  commentText: z.string().trim().min(1).max(300).default("LINK"),
  commenterHandle: z.string().trim().min(1).max(60).default("@demo_follower"),
});

export const idParamSchema = z
  .string()
  .trim()
  .min(3)
  .max(64)
  .regex(/^[a-zA-Z0-9_-]+$/, "Invalid identifier");

export const adminAgentLeadPatchSchema = z.object({
  id: idParamSchema,
  status: z.enum(["new", "contacted", "approved"]),
});

export const adminCreatorPatchSchema = z.object({
  action: z.enum(["approve", "reject", "block", "unblock"]),
  adminNote: z.string().trim().max(500).optional(),
  followersOverride: z
    .object({
      instagram: z.coerce.number().int().min(0).max(500000000).optional(),
      facebook: z.coerce.number().int().min(0).max(500000000).optional(),
      youtube: z.coerce.number().int().min(0).max(500000000).optional(),
    })
    .optional(),
});

export const adminWithdrawalPatchSchema = z.object({
  status: z.enum(["approved", "paid", "rejected"]),
  utrReference: z.string().trim().max(120).optional(),
  adminNote: z.string().trim().max(500).optional(),
});
