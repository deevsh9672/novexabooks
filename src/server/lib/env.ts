export function getEnv(key: string, fallback = ""): string {
  return process.env[key] ?? fallback;
}

export function requireEnv(key: string): string {
  const val = process.env[key];
  if (!val) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  return val;
}

export const serverEnv = {
  get mongodbUri() {
    return process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/sovereign_ebook";
  },
  get appSecret() {
    return (
      process.env.APP_SECRET ||
      "dev-only-insecure-app-secret-change-in-production-64chars"
    );
  },
  get readerSigningSecret() {
    return (
      process.env.READER_SIGNING_SECRET ||
      "dev-only-insecure-reader-secret-change-in-production-64chars"
    );
  },
  get cronSecret() {
    return process.env.CRON_SECRET || "dev-cron-secret";
  },
  get adminEmail() {
    return (process.env.ADMIN_EMAIL || "admin@novexabooks.com").toLowerCase();
  },
  get adminPasscode() {
    return process.env.ADMIN_PASSCODE || "SovereignAdmin!2026";
  },
  get adminPasswordSha256() {
    return process.env.ADMIN_PASSWORD_SHA256 || "";
  },
  get paymentGateway(): "razorpay" | "cashfree" {
    const configured = (process.env.PAYMENT_GATEWAY || "").trim().toLowerCase();
    if (configured === "razorpay") return "razorpay";
    if (configured === "cashfree") return "cashfree";
    const rzpReady = Boolean(
      (process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID) &&
        process.env.RAZORPAY_KEY_SECRET
    );
    const cfReady = Boolean(
      process.env.CASHFREE_APP_ID &&
        process.env.CASHFREE_SECRET_KEY &&
        !process.env.CASHFREE_APP_ID.includes("xxxx") &&
        !process.env.CASHFREE_SECRET_KEY.includes("xxxx")
    );
    return !rzpReady && cfReady ? "cashfree" : "razorpay";
  },
  get cashfreeEnv(): "sandbox" | "production" {
    return process.env.CASHFREE_ENV === "production" ||
      process.env.NEXT_PUBLIC_CASHFREE_ENV === "production"
      ? "production"
      : "sandbox";
  },
  get cashfreeAppId() {
    return process.env.CASHFREE_APP_ID || "";
  },
  get cashfreeSecretKey() {
    return process.env.CASHFREE_SECRET_KEY || "";
  },
  get cashfreeWebhookSecret() {
    return process.env.CASHFREE_WEBHOOK_SECRET || process.env.CASHFREE_SECRET_KEY || "";
  },
  get razorpayKeyId() {
    return process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || "";
  },
  get razorpayKeySecret() {
    return process.env.RAZORPAY_KEY_SECRET || "";
  },
  get razorpayWebhookSecret() {
    return process.env.RAZORPAY_WEBHOOK_SECRET || process.env.RAZORPAY_KEY_SECRET || "";
  },
  get emailProvider(): "brevo" | "resend" | "smtp" {
    if (process.env.EMAIL_PROVIDER === "resend") return "resend";
    if (process.env.EMAIL_PROVIDER === "smtp") return "smtp";
    return "brevo";
  },
  get brevoApiKey() {
    return process.env.BREVO_API_KEY || "";
  },
  get brevoSmtpLogin() {
    return process.env.BREVO_SMTP_LOGIN || "";
  },
  get smtpHost() {
    return (
      process.env.SMTP_HOST ||
      (process.env.BREVO_SMTP_LOGIN ? "smtp-relay.brevo.com" : "smtp.gmail.com")
    );
  },
  get smtpPort(): number {
    const parsed = Number(process.env.SMTP_PORT || "587");
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 587;
  },
  get smtpUser() {
    return process.env.SMTP_USER || process.env.BREVO_SMTP_LOGIN || "";
  },
  get smtpPass() {
    if (process.env.SMTP_PASS) return process.env.SMTP_PASS;
    const brevoKey = (process.env.BREVO_API_KEY || "").trim();
    return brevoKey.startsWith("xsmtpsib-") && process.env.BREVO_SMTP_LOGIN
      ? brevoKey
      : "";
  },
  get emailFromName() {
    return process.env.EMAIL_FROM_NAME || "NOVEXABOOKS";
  },
  get emailFromAddress() {
    return process.env.EMAIL_FROM_ADDRESS || "orders@novexabooks.com";
  },
  get storageDriver(): "local" | "r2" {
    return process.env.STORAGE_DRIVER === "r2" ? "r2" : "local";
  },
  get mediaStorageDriver(): "cloudinary" | "r2" | "local" {
    if (process.env.MEDIA_STORAGE_DRIVER === "r2") return "r2";
    if (process.env.MEDIA_STORAGE_DRIVER === "local") return "local";
    return "cloudinary";
  },
  get cloudinaryCloudName() {
    return process.env.CLOUDINARY_CLOUD_NAME || "";
  },
  get cloudinaryApiKey() {
    return process.env.CLOUDINARY_API_KEY || "";
  },
  get cloudinaryApiSecret() {
    return process.env.CLOUDINARY_API_SECRET || "";
  },
  get cloudinaryFolder() {
    return process.env.CLOUDINARY_FOLDER || "sovereign-ebook";
  },
  get maxDevicesPerOrder(): number {
    const parsed = Number(process.env.MAX_DEVICES_PER_ORDER || "3");
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 3;
  },
  get readerTokenTtlSeconds(): number {
    const parsed = Number(process.env.READER_TOKEN_TTL_SECONDS || "120");
    return Number.isFinite(parsed) && parsed >= 30 ? parsed : 120;
  },
  get metaAppId() {
    return process.env.META_APP_ID || "";
  },
  get metaAppSecret() {
    return process.env.META_APP_SECRET || "";
  },
  get metaWebhookVerifyToken() {
    return process.env.META_WEBHOOK_VERIFY_TOKEN || "novexabooks_meta_verify_2026";
  },
  get googleClientId() {
    return process.env.GOOGLE_CLIENT_ID || "";
  },
  get googleClientSecret() {
    return process.env.GOOGLE_CLIENT_SECRET || "";
  },
  get youtubeApiKey() {
    return process.env.YOUTUBE_API_KEY || "";
  },
};

/**
 * Resolves the canonical public origin for Cashfree URLs and email magic links,
 * handling reverse-proxied Hostinger/Nginx requests cleanly.
 */
export function resolveSiteOrigin(req: Request): {
  siteUrl: string;
  isHttps: boolean;
} {
  const configured = (process.env.NEXT_PUBLIC_SITE_URL || "").replace(/\/+$/, "");
  const protoHeader = (req.headers.get("x-forwarded-proto") || "")
    .split(",")[0]
    .trim()
    .toLowerCase();
  const hostHeader = (
    req.headers.get("x-forwarded-host") ||
    req.headers.get("host") ||
    ""
  )
    .split(",")[0]
    .trim();

  const urlObj = new URL(req.url);
  const proto = protoHeader === "https" || urlObj.protocol === "https:" ? "https" : "http";
  const isHttps = proto === "https";

  if (configured && !/localhost|127\.0\.0\.1/i.test(configured)) {
    return {
      siteUrl: configured,
      isHttps: isHttps || configured.startsWith("https://"),
    };
  }

  if (hostHeader && /^[a-zA-Z0-9.-]+(:\d+)?$/.test(hostHeader)) {
    return { siteUrl: `${proto}://${hostHeader}`, isHttps };
  }

  return {
    siteUrl: configured || urlObj.origin,
    isHttps,
  };
}
