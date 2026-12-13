import { loadLocalEnv } from "../lib/load-env";
loadLocalEnv();

import { tryConnectDB } from "../lib/db";
import { resetDemoDb } from "../lib/demo-store";
import {
  AccessGrant,
  Coupon,
  Order,
  Product,
  Review,
  SiteSetting,
  Subscriber,
  User,
} from "../models";
import {
  CAPITAL_COHORT_PAGES,
  PRICING_VAULT_PAGES,
  SAMPLE_BOOK_PAGES,
  generateSampleEbookPdf,
} from "../services/pdf-sample.service";
import { putPrivateObject } from "../services/storage.service";
import { sha256 } from "../lib/crypto";

async function seed() {
  console.log("Generating 3 sample private e-book/workbook PDFs...");
  const mainBook = generateSampleEbookPdf(SAMPLE_BOOK_PAGES);
  const fileKey = await putPrivateObject(
    "books/the-sovereign-playbook.pdf",
    mainBook.buffer,
    "application/pdf"
  );
  const pricingGuide = generateSampleEbookPdf(PRICING_VAULT_PAGES);
  await putPrivateObject(
    "books/asymmetric-pricing-vault.pdf",
    pricingGuide.buffer,
    "application/pdf"
  );
  const capitalGuide = generateSampleEbookPdf(CAPITAL_COHORT_PAGES);
  await putPrivateObject(
    "books/capital-distribution-cohort.pdf",
    capitalGuide.buffer,
    "application/pdf"
  );
  const pageCount = mainBook.pageCount;

  console.log("Seeding local dummy demo dataset (storage/dev-demo-db.json)...");
  const demoDb = resetDemoDb();
  console.log(
    `Demo store seeded: ${demoDb.products.length} products, ${demoDb.orders.length} orders, ${demoDb.users.length} customers, ${demoDb.coupons.length} coupons, ${demoDb.reviews.length} reviews, ${demoDb.subscribers.length} subscribers`
  );

  const conn = await tryConnectDB();
  if (!conn) {
    console.log(
      "MongoDB is not running locally; demo store fallback is active (ALLOW_DEMO_FALLBACK=true)."
    );
    console.log("Demo Reader Magic URL: /access/demo-reader-token");
    process.exit(0);
  }

  console.log("Connected to MongoDB — seeding live MongoDB collections...");

  const product = await Product.findOneAndUpdate(
    { slug: "the-sovereign-playbook" },
    {
      $set: {
        type: "ebook",
        title: "The Sovereign Playbook",
        titleHi: "द सॉवरेन प्लेबुक",
        slug: "the-sovereign-playbook",
        subtitle:
          "How Indian Creators & Operators Build ₹1 Cr+ High-Leverage Income Systems Without Burnout",
        subtitleHi:
          "भारतीय क्रिएटर्स और ऑपरेटर्स बिना बर्नआउट के ₹1 करोड़+ हाई-लेवरेज इनकम सिस्टम कैसे बनाते हैं",
        description:
          "A brutal, zero-fluff blueprint built specifically for the Indian digital economy. Learn how to stack high-ticket skills, productize knowledge into 95%-margin digital assets, command premium pricing without discounts, and allocate surplus cash into compounding wealth.",
        descriptionHi:
          "भारतीय डिजिटल अर्थव्यवस्था के लिए विशेष रूप से तैयार एक व्यावहारिक ब्लूप्रिंट।",
        coverImage: "/images/book-cover.svg",
        price: 499,
        compareAtPrice: 1499,
        fileKey,
        totalPages: pageCount,
        previewVideoId: "",
        bonusVideoIds: [],
        language: "bilingual",
        published: true,
        featured: true,
      },
    },
    { upsert: true, new: true }
  );

  await Product.findOneAndUpdate(
    { slug: "asymmetric-pricing-vault" },
    {
      $setOnInsert: {
        type: "video",
        title: "Asymmetric Pricing & High-Ticket Closing Vault",
        slug: "asymmetric-pricing-vault",
        subtitle: "3-Hour Deep-Dive Video Breakdown for Indian Consultants & Agencies",
        description:
          "Watch live sales calls, proposal teardowns, and retainer structuring frameworks built for Indian B2B buyers.",
        coverImage: "/images/book-cover.svg",
        price: 1499,
        compareAtPrice: 3999,
        fileKey,
        totalPages: pageCount,
        language: "en",
        published: true,
        featured: false,
      },
    },
    { upsert: true, new: true }
  );

  await SiteSetting.findOneAndUpdate(
    { key: "default" },
    {
      $setOnInsert: {
        key: "default",
        brandName: "SOVEREIGN",
        featuredProductId: product._id,
        showShop: false,
        showBundles: false,
        enableStartWorkingModule: false,
      },
    },
    { upsert: true, new: true }
  );

  for (const c of demoDb.coupons) {
    await Coupon.findOneAndUpdate(
      { code: c.code },
      {
        $set: {
          code: c.code,
          type: c.type,
          value: c.value,
          usageLimit: c.usageLimit,
          active: c.active,
        },
      },
      { upsert: true, new: true }
    );
  }

  for (const s of demoDb.subscribers) {
    await Subscriber.findOneAndUpdate(
      { email: s.email },
      { $setOnInsert: { email: s.email, source: s.source } },
      { upsert: true }
    );
  }

  const demoUser = await User.findOneAndUpdate(
    { email: "rohan.deshmukh@example.in" },
    {
      $setOnInsert: {
        name: "Rohan Deshmukh",
        email: "rohan.deshmukh@example.in",
        phone: "9820112233",
        role: "customer",
      },
    },
    { upsert: true, new: true }
  );

  const demoOrder = await Order.findOneAndUpdate(
    { orderNumber: "SOV-2026-10421" },
    {
      $setOnInsert: {
        orderNumber: "SOV-2026-10421",
        user: demoUser._id,
        productId: product._id,
        couponCode: "SOVEREIGN10",
        discountAmount: 50,
        amount: 449,
        currency: "INR",
        razorpayOrderId: "order_demo_10421",
        paymentId: "pay_demo_10421",
        status: "paid",
        paidAt: new Date(),
      },
    },
    { upsert: true, new: true }
  );

  await AccessGrant.findOneAndUpdate(
    { orderId: demoOrder._id },
    {
      $setOnInsert: {
        userId: demoUser._id,
        productId: product._id,
        orderId: demoOrder._id,
        tokenHash: sha256("demo-reader-token"),
        maxDevices: 3,
        lastPage: 1,
        revoked: false,
      },
    },
    { upsert: true, new: true }
  );

  const existingReviews = await Review.countDocuments({ productId: product._id });
  if (existingReviews === 0) {
    await Review.insertMany(
      demoDb.reviews.map((r) => ({
        productId: product._id,
        name: r.name,
        city: r.city,
        rating: r.rating,
        text: r.text,
        approved: r.approved,
      }))
    );
  }

  console.log("MongoDB seed completed successfully.");
  process.exit(0);
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
