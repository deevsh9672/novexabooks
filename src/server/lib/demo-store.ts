import fs from "fs";
import path from "path";
import crypto from "crypto";
import { sha256 } from "./crypto";
import { hashPassword } from "./password";

const DEMO_DB_PATH = path.resolve(process.cwd(), "storage", "dev-demo-db.json");

export interface DemoProduct {
  _id: string;
  type: "ebook" | "video" | "course";
  title: string;
  titleHi?: string;
  slug: string;
  subtitle?: string;
  subtitleHi?: string;
  description: string;
  descriptionHi?: string;
  coverImage: string;
  price: number;
  compareAtPrice?: number;
  fileKey: string;
  pagesPrefix?: string;
  totalPages: number;
  freePreviewPages: number;
  previewVideoId?: string;
  secondaryVideoId?: string;
  bonusVideoIds: string[];
  language: "en" | "hi" | "bilingual";
  published: boolean;
  featured: boolean;
  createdAt: string;
}

export interface DemoUser {
  _id: string;
  name: string;
  email: string;
  phone: string;
  role: "customer" | "admin";
  passwordHash?: string;
  createdAt: string;
}

export interface DemoOrder {
  _id: string;
  orderNumber: string;
  user: string;
  productId: string;
  couponCode?: string;
  discountAmount: number;
  amount: number;
  currency: string;
  paymentGateway?: "cashfree" | "razorpay";
  gatewayOrderId?: string;
  paymentSessionId?: string;
  razorpayOrderId: string;
  paymentLinkId?: string;
  paymentLinkUrl?: string;
  paymentId?: string;
  status: "pending" | "paid" | "failed" | "refunded";
  creatorId?: string;
  creatorSlug?: string;
  sourcePlatform?: "instagram" | "facebook" | "youtube" | "direct";
  gstAmountInr?: number;
  creatorCommissionInr?: number;
  gatewayFeeInr?: number;
  netCompanyShareInr?: number;
  commissionCredited?: boolean;
  abandonedEmailSentAt?: string;
  paidAt?: string;
  refundedAt?: string;
  createdAt: string;
}

export interface DemoAccessGrant {
  _id: string;
  userId: string;
  productId: string;
  orderId: string;
  tokenHash: string;
  activeSessions: Array<{
    sessionId: string;
    userAgent: string;
    ipHash: string;
    lastSeenAt: string;
    createdAt: string;
  }>;
  maxDevices: number;
  lastPage: number;
  revoked: boolean;
  createdAt: string;
}

export interface DemoCoupon {
  _id: string;
  code: string;
  type: "percent" | "flat";
  value: number;
  expiry?: string;
  usageLimit: number;
  usedCount: number;
  active: boolean;
  createdAt: string;
}

export interface DemoReview {
  _id: string;
  productId: string;
  name: string;
  city?: string;
  rating: number;
  text: string;
  approved: boolean;
  createdAt: string;
}

export interface DemoSubscriber {
  _id: string;
  email: string;
  source: "exit-intent" | "footer" | "lead-magnet" | "checkout";
  createdAt: string;
}

export interface DemoAgentLead {
  _id: string;
  userId?: string;
  userEmail?: string;
  name: string;
  aadhaarMasked: string;
  aadhaarHash: string;
  phone: string;
  city?: string;
  status: "new" | "contacted" | "approved";
  createdAt: string;
}

export interface DemoSiteSetting {
  _id: string;
  key: string;
  brandName: string;
  announcementBar: string;
  announcementBarHi: string;
  heroTitle: string;
  heroTitleHi: string;
  heroSubtitle: string;
  heroSubtitleHi: string;
  featuredProductId: string;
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
}

export interface DemoSocialAccount {
  connected: boolean;
  handle?: string;
  profileUrl?: string;
  accountId?: string;
  followersCount: number;
  verifiedBy: "none" | "oauth" | "admin" | "pending_admin";
  eligible: boolean;
  encryptedAccessToken?: string;
  encryptedRefreshToken?: string;
  connectedAt?: string;
}

export interface DemoCreator {
  _id: string;
  name: string;
  phone: string;
  email: string;
  passwordHash: string;
  creatorSlug: string;
  status: "active" | "blocked";
  eligibilityStatus: "pending" | "eligible" | "not_eligible";
  adminNote?: string;
  socialAccounts: {
    instagram: DemoSocialAccount;
    facebook: DemoSocialAccount;
    youtube: DemoSocialAccount;
  };
  commentSettings: {
    keywords: string[];
    dmMessageTemplate: string;
    youtubeReplyTemplate: string;
    defaultCommentReply?: string;
    selectedReelId?: string;
    selectedReelUrl?: string;
    selectedProductId?: string;
    instagramEnabled: boolean;
    facebookEnabled: boolean;
    youtubeEnabled: boolean;
  };
  payoutDetails: {
    method: "upi" | "bank";
    upiId?: string;
    accountHolderName?: string;
    bankName?: string;
    accountNumber?: string;
    ifscCode?: string;
  };
  stats: {
    totalClicks: number;
    totalSalesCount: number;
    instagramSales: number;
    facebookSales: number;
    youtubeSales: number;
    directSales: number;
    totalEarningsInr: number;
    pendingCommissionInr: number;
    availableBalanceInr: number;
    pendingWithdrawalInr: number;
    completedPayoutInr: number;
  };
  createdAt: string;
}

export interface DemoCreatorWithdrawal {
  _id: string;
  creatorId: string;
  amountInr: number;
  method: "upi" | "bank";
  payoutSnapshot: {
    upiId?: string;
    accountHolderName?: string;
    bankName?: string;
    accountNumber?: string;
    ifscCode?: string;
  };
  status: "pending" | "approved" | "paid" | "rejected";
  utrReference?: string;
  adminNote?: string;
  processedAt?: string;
  createdAt: string;
}

export interface DemoCommentAutomationLog {
  _id: string;
  creatorId: string;
  platform: "instagram" | "facebook" | "youtube";
  commentId?: string;
  commenterHandle: string;
  commentText: string;
  matchedKeyword: string;
  replyStatus: "sent" | "queued" | "skipped" | "failed";
  detail?: string;
  createdAt: string;
}

export interface DemoDatabase {
  products: DemoProduct[];
  users: DemoUser[];
  orders: DemoOrder[];
  accessGrants: DemoAccessGrant[];
  coupons: DemoCoupon[];
  reviews: DemoReview[];
  subscribers: DemoSubscriber[];
  agentLeads: DemoAgentLead[];
  creators: DemoCreator[];
  creatorWithdrawals: DemoCreatorWithdrawal[];
  commentAutomationLogs: DemoCommentAutomationLog[];
  settings: DemoSiteSetting;
}

export function newDemoId(): string {
  return crypto.randomBytes(12).toString("hex");
}

export function createInitialDemoDatabase(): DemoDatabase {
  const now = Date.now();
  const hoursAgo = (h: number) => new Date(now - h * 3600_000).toISOString();
  const daysAgo = (d: number) => new Date(now - d * 86400_000).toISOString();

  const p1Id = "675000000000000000000001";
  const p2Id = "675000000000000000000002";
  const p3Id = "675000000000000000000003";

  const u1Id = "675100000000000000000001";
  const u2Id = "675100000000000000000002";
  const u3Id = "675100000000000000000003";
  const u4Id = "675100000000000000000004";
  const u5Id = "675100000000000000000005";
  const uTestId = "675100000000000000000099";

  const o1Id = "675200000000000000000001";
  const o2Id = "675200000000000000000002";
  const o3Id = "675200000000000000000003";
  const o4Id = "675200000000000000000004";
  const o5Id = "675200000000000000000005";
  const o6Id = "675200000000000000000006";
  const oTestId = "675200000000000000000099";

  const defaultTestPwdHash = hashPassword("TestUser@123");

  return {
    products: [
      {
        _id: p1Id,
        type: "ebook",
        title: "The Novexabooks Playbook",
        titleHi: "द नोवेक्साबुक्स प्लेबुक",
        slug: "the-novexabooks-playbook",
        subtitle:
          "16-Page Master Edition: Network Business & Success Guide (Multi-Language)",
        subtitleHi:
          "16-पेज डिजिटल बुक: नेटवर्क व्यापार सफलता का रास्ता (सभी भाषाओं में पढ़ें)",
        description:
          "Read the first 3 pages free in Hindi, English, Hinglish or regional languages, then unlock all 16 pages + private video vault.",
        descriptionHi:
          "पहले 3 पन्ने अपनी पसंदीदा भाषा में मुफ्त पढ़ें, फिर पूरी 16-पेज डिजिटल बुक और वीडियो वॉल्ट अनलॉक करें।",
        coverImage: "/images/book-cover.svg",
        price: 159,
        compareAtPrice: 999,
        fileKey: "books/network-business-16p.pdf",
        totalPages: 16,
        freePreviewPages: 3,
        previewVideoId:
          "https://res.cloudinary.com/lnr0jwrw/video/upload/vc_h264,q_auto/v1797955696/novexabooks-ebook/videos/novexabooks-preview-1797955458655.mp4",
        secondaryVideoId:
          "https://res.cloudinary.com/lnr0jwrw/video/upload/vc_h264,q_auto/v1797959111/novexabooks-ebook/videos/novexabooks-influencer-1797958889005.mp4",
        bonusVideoIds: [
          "https://res.cloudinary.com/lnr0jwrw/video/upload/v1797990543/novexabooks-ebook/videos/novexabooks-paid-vault-1797989898498-8c1a9a2f.mp4",
        ],
        language: "bilingual",
        published: true,
        featured: true,
        createdAt: daysAgo(25),
      },
      {
        _id: p2Id,
        type: "video",
        title: "Asymmetric Pricing & High-Ticket Closing Vault",
        titleHi: "असिमेट्रिक प्राइसिंग और हाई-टिकट क्लोज़िंग वॉल्ट",
        slug: "asymmetric-pricing-vault",
        subtitle: "Deep-Dive Video Breakdown for Indian Partners & Consultants",
        description:
          "Watch live sales calls, proposal teardowns, and ₹50k–₹2.5L/month retainer structuring frameworks.",
        coverImage: "/images/book-cover.svg",
        price: 1499,
        compareAtPrice: 3999,
        fileKey: "books/asymmetric-pricing-vault.pdf",
        totalPages: 6,
        freePreviewPages: 2,
        previewVideoId: "demo:teaser",
        secondaryVideoId: "demo:bonus-3",
        bonusVideoIds: ["demo:bonus-1", "demo:bonus-3"],
        language: "en",
        published: true,
        featured: false,
        createdAt: daysAgo(12),
      },
      {
        _id: p3Id,
        type: "course",
        title: "The ₹1 Cr Capital & Distribution Cohort",
        titleHi: "₹1 करोड़ कैपिटल और डिस्ट्रीब्यूशन कोहोर्ट",
        slug: "capital-distribution-cohort",
        subtitle: "Complete Systems Architecture for Solo Digital Founders",
        description:
          "End-to-end course covering distribution loops, automated Cashfree funnels, and tax-efficient INR capital allocation.",
        coverImage: "/images/book-cover.svg",
        price: 2999,
        compareAtPrice: 6999,
        fileKey: "books/capital-distribution-cohort.pdf",
        totalPages: 6,
        freePreviewPages: 2,
        previewVideoId: "demo:teaser",
        secondaryVideoId: "demo:bonus-2",
        bonusVideoIds: ["demo:bonus-2", "demo:bonus-3"],
        language: "bilingual",
        published: true,
        featured: false,
        createdAt: daysAgo(4),
      },
    ],
    users: [
      {
        _id: u1Id,
        name: "Rohan Deshmukh",
        email: "rohan.deshmukh@example.in",
        phone: "9820112233",
        role: "customer",
        passwordHash: defaultTestPwdHash,
        createdAt: hoursAgo(2),
      },
      {
        _id: u2Id,
        name: "Ananya Iyer",
        email: "ananya.iyer@example.in",
        phone: "9845098765",
        role: "customer",
        createdAt: daysAgo(2),
      },
      {
        _id: u3Id,
        name: "Vikramaditya Singh",
        email: "vikram.singh@example.in",
        phone: "9829011223",
        role: "customer",
        createdAt: daysAgo(5),
      },
      {
        _id: u4Id,
        name: "Meera Nair",
        email: "meera.nair@example.in",
        phone: "9895044556",
        role: "customer",
        createdAt: daysAgo(11),
      },
      {
        _id: u5Id,
        name: "Kabir Verma",
        email: "kabir.verma@example.in",
        phone: "9811077889",
        role: "customer",
        createdAt: hoursAgo(4),
      },
      {
        _id: uTestId,
        name: "Test Reviewer",
        email: "tester@novexabooks.com",
        phone: "9876543210",
        role: "customer",
        passwordHash: defaultTestPwdHash,
        createdAt: hoursAgo(1),
      },
    ],
    orders: [
      {
        _id: o1Id,
        orderNumber: "SOV-2026-10421",
        user: u1Id,
        productId: p1Id,
        couponCode: "SOVEREIGN10",
        discountAmount: 50,
        amount: 449,
        currency: "INR",
        paymentGateway: "cashfree",
        gatewayOrderId: "SOV-2026-10421",
        razorpayOrderId: "order_demo_10421",
        paymentId: "cf_demo_10421",
        status: "paid",
        paidAt: hoursAgo(2),
        createdAt: hoursAgo(2),
      },
      {
        _id: o2Id,
        orderNumber: "SOV-2026-10422",
        user: u2Id,
        productId: p1Id,
        discountAmount: 0,
        amount: 499,
        currency: "INR",
        paymentGateway: "cashfree",
        gatewayOrderId: "SOV-2026-10422",
        razorpayOrderId: "order_demo_10422",
        paymentId: "cf_demo_10422",
        status: "paid",
        paidAt: daysAgo(2),
        createdAt: daysAgo(2),
      },
      {
        _id: o3Id,
        orderNumber: "SOV-2026-10423",
        user: u3Id,
        productId: p2Id,
        couponCode: "LAUNCH100",
        discountAmount: 100,
        amount: 1399,
        currency: "INR",
        paymentGateway: "cashfree",
        gatewayOrderId: "SOV-2026-10423",
        razorpayOrderId: "order_demo_10423",
        paymentId: "cf_demo_10423",
        status: "paid",
        paidAt: daysAgo(5),
        createdAt: daysAgo(5),
      },
      {
        _id: o4Id,
        orderNumber: "SOV-2026-10424",
        user: u4Id,
        productId: p1Id,
        discountAmount: 0,
        amount: 499,
        currency: "INR",
        paymentGateway: "cashfree",
        gatewayOrderId: "SOV-2026-10424",
        razorpayOrderId: "order_demo_10424",
        paymentId: "cf_demo_10424",
        status: "paid",
        paidAt: daysAgo(11),
        createdAt: daysAgo(11),
      },
      {
        _id: o5Id,
        orderNumber: "SOV-2026-10425",
        user: u5Id,
        productId: p1Id,
        discountAmount: 0,
        amount: 499,
        currency: "INR",
        paymentGateway: "cashfree",
        gatewayOrderId: "SOV-2026-10425",
        razorpayOrderId: "order_demo_10425",
        status: "pending",
        createdAt: hoursAgo(3),
      },
      {
        _id: o6Id,
        orderNumber: "SOV-2026-10426",
        user: u2Id,
        productId: p2Id,
        discountAmount: 0,
        amount: 1499,
        currency: "INR",
        paymentGateway: "cashfree",
        gatewayOrderId: "SOV-2026-10426",
        razorpayOrderId: "order_demo_10426",
        paymentId: "cf_demo_10426",
        status: "refunded",
        refundedAt: daysAgo(1),
        createdAt: daysAgo(3),
      },
      {
        _id: oTestId,
        orderNumber: "SOV-2026-TEST01",
        user: uTestId,
        productId: p1Id,
        couponCode: "SOVEREIGN10",
        discountAmount: 50,
        amount: 449,
        currency: "INR",
        paymentGateway: "cashfree",
        gatewayOrderId: "SOV-2026-TEST01",
        razorpayOrderId: "order_test_account_01",
        paymentId: "cf_test_account_01",
        status: "paid",
        paidAt: hoursAgo(1),
        createdAt: hoursAgo(1),
      },
    ],
    accessGrants: [
      {
        _id: "675300000000000000000099",
        userId: uTestId,
        productId: p1Id,
        orderId: oTestId,
        tokenHash: sha256("test-account-token"),
        activeSessions: [],
        maxDevices: 5,
        lastPage: 1,
        revoked: false,
        createdAt: hoursAgo(1),
      },
      {
        _id: "675300000000000000000001",
        userId: u1Id,
        productId: p1Id,
        orderId: o1Id,
        tokenHash: sha256("demo-reader-token"),
        activeSessions: [],
        maxDevices: 3,
        lastPage: 1,
        revoked: false,
        createdAt: hoursAgo(2),
      },
      {
        _id: "675300000000000000000002",
        userId: u2Id,
        productId: p1Id,
        orderId: o2Id,
        tokenHash: sha256("demo-reader-token-2"),
        activeSessions: [],
        maxDevices: 3,
        lastPage: 1,
        revoked: false,
        createdAt: daysAgo(2),
      },
    ],
    coupons: [
      {
        _id: "675400000000000000000001",
        code: "SOVEREIGN10",
        type: "percent",
        value: 10,
        usageLimit: 5000,
        usedCount: 42,
        active: true,
        createdAt: daysAgo(25),
      },
      {
        _id: "675400000000000000000002",
        code: "LAUNCH100",
        type: "flat",
        value: 100,
        usageLimit: 1000,
        usedCount: 19,
        active: true,
        createdAt: daysAgo(20),
      },
      {
        _id: "675400000000000000000003",
        code: "FOUNDER25",
        type: "percent",
        value: 25,
        usageLimit: 100,
        usedCount: 100,
        active: false,
        createdAt: daysAgo(15),
      },
    ],
    reviews: [
      {
        _id: "675500000000000000000001",
        productId: p1Id,
        name: "Rohan Deshmukh",
        city: "Pune",
        rating: 5,
        text: "Chapter 3 alone helped me repackage my Notion & automation consulting into a ₹24,000 fixed-scope sprint. Paid for itself 48x in two weeks.",
        approved: true,
        createdAt: daysAgo(10),
      },
      {
        _id: "675500000000000000000002",
        productId: p1Id,
        name: "Ananya Iyer",
        city: "Bengaluru",
        rating: 5,
        text: "Finally an Indian wealth playbook that doesn't recycle generic US Twitter threads. Crisp, practical, and the reader experience feels like a luxury journal.",
        approved: true,
        createdAt: daysAgo(8),
      },
      {
        _id: "675500000000000000000003",
        productId: p1Id,
        name: "Vikramaditya Singh",
        city: "Jaipur",
        rating: 5,
        text: "The capital allocation rules and 30-day launch protocol gave me total clarity. Went from side-hustle confusion to ₹1.8L/month retainer revenue.",
        approved: true,
        createdAt: daysAgo(6),
      },
      {
        _id: "675500000000000000000004",
        productId: p1Id,
        name: "Meera Nair",
        city: "Kochi",
        rating: 5,
        text: "Read the 3 free pages first, immediately unlocked the full 16-page edition. Worth every rupee.",
        approved: true,
        createdAt: daysAgo(3),
      },
      {
        _id: "675500000000000000000005",
        productId: p1Id,
        name: "Siddharth Kulkarni",
        city: "Mumbai",
        rating: 5,
        text: "Pending moderation sample: Loved the section on recurring insurance & partner commissions.",
        approved: false,
        createdAt: hoursAgo(6),
      },
    ],
    subscribers: [
      {
        _id: "675600000000000000000001",
        email: "aarav.k@example.in",
        source: "exit-intent",
        createdAt: hoursAgo(5),
      },
      {
        _id: "675600000000000000000002",
        email: "priya.menon@example.in",
        source: "footer",
        createdAt: daysAgo(1),
      },
      {
        _id: "675600000000000000000003",
        email: "dev.kapoor@example.in",
        source: "exit-intent",
        createdAt: daysAgo(2),
      },
      {
        _id: "675600000000000000000004",
        email: "nehagupta@example.in",
        source: "lead-magnet",
        createdAt: daysAgo(4),
      },
      {
        _id: "675600000000000000000005",
        email: "rohan.deshmukh@example.in",
        source: "checkout",
        createdAt: hoursAgo(2),
      },
    ],
    agentLeads: [
      {
        _id: "675800000000000000000001",
        name: "Ramesh Sharma",
        aadhaarMasked: "XXXX-XXXX-4821",
        aadhaarHash: sha256("123456784821"),
        phone: "9820011223",
        city: "Jaipur",
        status: "new",
        createdAt: hoursAgo(4),
      },
    ],
    settings: {
      _id: "675700000000000000000001",
      key: "default",
      brandName: "NOVEXABOOKS",
      announcementBar:
        "NOVEXABOOKS EDITION: Read 3 Pages Free • Unlock Full 22-Page Book & 2 Videos • Code SOVEREIGN10",
      announcementBarHi:
        "NOVEXABOOKS एडिशन: पहले 3 पेज मुफ्त पढ़ें • पूरा 22-पेज ई-बुक और वीडियो अनलॉक करें • कोड SOVEREIGN10",
      heroTitle: "Stop Trading Hours for Rupees. Build Novexabooks Wealth.",
      heroTitleHi:
        "घंटों के बदले पैसे कमाना बंद करें। अपनी संप्रभु संपत्ति बनाएं।",
      heroSubtitle:
        "Read the first 3 pages free. Unlock all 22 pages, private training videos, and partner agency blueprints on Novexabooks.",
      heroSubtitleHi:
        "पहले 3 पेज मुफ्त पढ़ें। Novexabooks पर पूरी 22-पेज ई-बुक, प्राइवेट ट्रेनिंग वीडियो और पार्टनर एजेंसी ब्लूप्रिंट अनलॉक करें।",
      featuredProductId: p1Id,
      showShop: false,
      showBundles: false,
      enableStartWorkingModule: false,
      socialLinks: {
        instagram: "https://instagram.com",
        youtube: "https://youtube.com",
        twitter: "https://x.com",
        linkedin: "https://linkedin.com",
      },
      seo: {
        title: "NOVEXABOOKS — The 16-Page Business & Success Playbook",
        description:
          "Read 3 pages free, then unlock the 16-page Novexabooks digital book & private videos with Cashfree UPI checkout.",
        ogImage: "/images/book-cover.svg",
      },
    },
    creators: [
      {
        _id: "675800000000000000000001",
        name: "Creator Demo",
        phone: "9811223344",
        email: "creator@novexabooks.com",
        passwordHash: hashPassword("Creator@123"),
        creatorSlug: "creator123",
        status: "active",
        eligibilityStatus: "eligible",
        socialAccounts: {
          instagram: {
            connected: true,
            handle: "@creator123_in",
            profileUrl: "https://instagram.com/creator123_in",
            followersCount: 1250,
            verifiedBy: "admin",
            eligible: true,
            connectedAt: daysAgo(5),
          },
          facebook: {
            connected: false,
            followersCount: 0,
            verifiedBy: "none",
            eligible: false,
          },
          youtube: {
            connected: true,
            handle: "@Creator123Official",
            profileUrl: "https://youtube.com/@Creator123Official",
            followersCount: 420,
            verifiedBy: "admin",
            eligible: true,
            connectedAt: daysAgo(5),
          },
        },
        commentSettings: {
          keywords: ["LINK", "BUY", "BOOK"],
          dmMessageTemplate:
            "Namaste! Here is your exclusive link to read & unlock the digital book (₹159): {{link}}",
          youtubeReplyTemplate:
            "Namaste! Read 3 free pages & unlock the full digital book here: {{link}}",
          instagramEnabled: true,
          facebookEnabled: true,
          youtubeEnabled: true,
        },
        payoutDetails: {
          method: "upi",
          upiId: "creator123@upi",
        },
        stats: {
          totalClicks: 42,
          totalSalesCount: 2,
          instagramSales: 1,
          facebookSales: 0,
          youtubeSales: 1,
          directSales: 0,
          totalEarningsInr: 53.9,
          pendingCommissionInr: 0,
          availableBalanceInr: 53.9,
          pendingWithdrawalInr: 0,
          completedPayoutInr: 0,
        },
        createdAt: daysAgo(5),
      },
    ],
    creatorWithdrawals: [],
    commentAutomationLogs: [],
  };
}

export function isDemoFallbackEnabled(): boolean {
  return process.env.ALLOW_DEMO_FALLBACK === "true";
}

export function readDemoDb(): DemoDatabase {
  if (!fs.existsSync(DEMO_DB_PATH)) {
    const initial = createInitialDemoDatabase();
    writeDemoDb(initial);
    return initial;
  }
  const raw = fs.readFileSync(DEMO_DB_PATH, "utf8");
  const parsed = JSON.parse(raw) as DemoDatabase;
  if (!parsed.agentLeads) parsed.agentLeads = [];
  if (!parsed.creators) parsed.creators = [];
  if (!parsed.creatorWithdrawals) parsed.creatorWithdrawals = [];
  if (!parsed.commentAutomationLogs) parsed.commentAutomationLogs = [];
  return parsed;
}

export function writeDemoDb(db: DemoDatabase): void {
  fs.mkdirSync(path.dirname(DEMO_DB_PATH), { recursive: true });
  fs.writeFileSync(DEMO_DB_PATH, JSON.stringify(db, null, 2), "utf8");
}

export function resetDemoDb(): DemoDatabase {
  const initial = createInitialDemoDatabase();
  writeDemoDb(initial);
  return initial;
}
