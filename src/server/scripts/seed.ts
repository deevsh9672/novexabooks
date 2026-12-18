import { loadLocalEnv } from "../lib/load-env";
loadLocalEnv();

import { tryConnectDB } from "../lib/db";
import { resetDemoDb } from "../lib/demo-store";
import {
  AccessGrant,
  AgentLead,
  Coupon,
  Order,
  Product,
  Review,
  SiteSetting,
  Subscriber,
  User,
} from "../models";
import {
  SAMPLE_BOOK_PAGES,
  generateSampleEbookPdf,
} from "../services/pdf-sample.service";
import { putPrivateObject } from "../services/storage.service";
import { sha256 } from "../lib/crypto";
import { hashPassword } from "../lib/password";

async function seed() {
  console.log("Seeding Novexabooks 16-Page Digital E-Book PDF + companion PDFs...");
  let fileKey = "books/network-business-16p.pdf";
  let pageCount = 16;
  try {
    const fs = await import("fs/promises");
    const path = await import("path");
    const realPdfPath = path.resolve(
      process.cwd(),
      "storage",
      "private",
      "books",
      "network-business-16p.pdf"
    );
    const realPdfBuf = await fs.readFile(realPdfPath);
    fileKey = await putPrivateObject(
      "books/network-business-16p.pdf",
      realPdfBuf,
      "application/pdf"
    );
  } catch {
    const mainBook = generateSampleEbookPdf(SAMPLE_BOOK_PAGES);
    fileKey = await putPrivateObject(
      "books/novexabooks-master-edition.pdf",
      mainBook.buffer,
      "application/pdf"
    );
    pageCount = mainBook.pageCount;
  }

  console.log("Seeding local demo dataset (storage/dev-demo-db.json)...");
  const demoDb = resetDemoDb();
  console.log(
    `Demo store seeded: ${demoDb.products.length} products (${pageCount}-page main book), ${demoDb.orders.length} orders, ${demoDb.users.length} customers, ${demoDb.agentLeads.length} agent leads`
  );

  const conn = await tryConnectDB();
  if (!conn) {
    console.log(
      "MongoDB unreachable locally; demo store fallback is active (ALLOW_DEMO_FALLBACK=true)."
    );
    console.log("Test Customer Login: tester@novexabooks.com / TestUser@123");
    console.log("Demo Magic Link: /access/test-account-token");
    process.exit(0);
  }

  console.log("Connected to MongoDB — seeding live MongoDB collections...");

  const product = await Product.findOneAndUpdate(
    { slug: "the-novexabooks-playbook" },
    {
      $set: {
        type: "ebook",
        title: "The Novexabooks Playbook",
        titleHi: "द नोवेक्साबुक्स प्लेबुक",
        slug: "the-novexabooks-playbook",
        subtitle:
          "16-Page Digital Book: Network Business & Success Guide (Multi-Language)",
        subtitleHi:
          "16-पेज डिजिटल बुक: नेटवर्क व्यापार सफलता का रास्ता (सभी भाषाओं में पढ़ें)",
        description:
          "Read the first 3 pages free in Hindi, English, Hinglish or regional languages, then unlock all 16 pages + private video vault.",
        descriptionHi:
          "पहले 3 पन्ने अपनी पसंदीदा भाषा में मुफ्त पढ़ें, फिर पूरी 16-पेज डिजिटल बुक अनलॉक करें।",
        coverImage: "/images/book-cover.svg",
        price: 116.82,
        compareAtPrice: 999,
        fileKey,
        totalPages: pageCount,
        freePreviewPages: 3,
        language: "bilingual",
        published: true,
        featured: true,
      },
    },
    { upsert: true, new: true }
  );

  await SiteSetting.findOneAndUpdate(
    { key: "default" },
    {
      $set: {
        brandName: "NOVEXABOOKS",
        featuredProductId: product._id,
        "seo.title": "NOVEXABOOKS — The Novexabooks Playbook",
      },
      $setOnInsert: {
        key: "default",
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

  const testPwd = hashPassword("TestUser@123");
  const testUser = await User.findOneAndUpdate(
    { email: "tester@novexabooks.com" },
    {
      $set: {
        name: "Test Reviewer",
        phone: "9876543210",
        passwordHash: testPwd,
      },
      $setOnInsert: {
        email: "tester@novexabooks.com",
        role: "customer",
      },
    },
    { upsert: true, new: true }
  );

  const testOrder = await Order.findOneAndUpdate(
    { orderNumber: "SOV-2026-TEST01" },
    {
      $set: {
        user: testUser._id,
        productId: product._id,
        status: "paid",
      },
      $setOnInsert: {
        orderNumber: "SOV-2026-TEST01",
        couponCode: "SOVEREIGN10",
        discountAmount: 50,
        amount: 116.82,
        currency: "INR",
        paymentGateway: "cashfree",
        gatewayOrderId: "SOV-2026-TEST01",
        razorpayOrderId: "order_test_account_01",
        paymentId: "cf_test_account_01",
        paidAt: new Date(),
      },
    },
    { upsert: true, new: true }
  );

  const testTokenHash = sha256("test-account-token");
  await AccessGrant.findOneAndUpdate(
    { $or: [{ tokenHash: testTokenHash }, { orderId: testOrder._id }] },
    {
      $set: {
        tokenHash: testTokenHash,
        userId: testUser._id,
        productId: product._id,
        orderId: testOrder._id,
        revoked: false,
        maxDevices: 5,
      },
      $setOnInsert: {
        lastPage: 1,
      },
    },
    { upsert: true, new: true }
  );

  await AgentLead.findOneAndUpdate(
    { aadhaarHash: sha256("123456784821") },
    {
      $setOnInsert: {
        name: "Ramesh Sharma",
        aadhaarMasked: "XXXX-XXXX-4821",
        aadhaarHash: sha256("123456784821"),
        phone: "9820011223",
        city: "Jaipur",
        status: "new",
      },
    },
    { upsert: true }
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
