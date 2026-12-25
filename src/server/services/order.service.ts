import { brandConfig } from "@/config/brand";
import { tryConnectDB } from "../lib/db";
import { newDemoId, readDemoDb, writeDemoDb } from "../lib/demo-store";
import { serverEnv } from "../lib/env";
import {
  generateOpaqueToken,
  sha256,
  verifyRazorpayWebhookSignature,
} from "../lib/crypto";
import { AccessGrant, Coupon, Creator, Order, Product, User } from "../models";
import { validateCouponForPrice } from "./coupon.service";
import { resolveActiveEligibleCreatorBySlug } from "./creator.service";
import { getCreatorCommissionBreakdown, round2 } from "@/lib/pricing";
import {
  createCashfreeOrder,
  createCashfreeRefund,
  fetchCashfreeOrderStatus,
  isCashfreeConfigured,
  verifyCashfreeWebhookSignature,
} from "./cashfree.service";
import {
  checkRazorpayOrderStatus,
  checkRazorpayPaymentLinkStatus,
  createRazorpayOrder,
  createRazorpayPaymentLink,
  getRazorpayClient,
  isRazorpayConfigured,
  verifyRazorpayOrderPayment,
} from "./razorpay.service";
import {
  sendOrderConfirmationEmail,
  sendRefundNoticeEmail,
} from "./email.service";

function generateOrderNumber(): string {
  const yr = new Date().getFullYear();
  const rand = Math.floor(10000 + Math.random() * 89999);
  return `SOV-${yr}-${rand}`;
}

export async function createCheckoutOrder(input: {
  productId: string;
  name: string;
  email: string;
  phone: string;
  couponCode?: string;
  creatorSlug?: string;
  sourcePlatform?: "instagram" | "facebook" | "youtube" | "direct";
  siteUrl?: string;
  checkoutMode?: "standard" | "payment_link" | "upi_qr";
}) {
  const conn = await tryConnectDB();
  const sourcePlatform = input.sourcePlatform || "direct";
  const matchedCreator = input.creatorSlug
    ? await resolveActiveEligibleCreatorBySlug(input.creatorSlug)
    : null;

  if (!conn) {
    const db = readDemoDb();
    let product = db.products.find(
      (p) => p._id === input.productId && p.published
    );
    if (!product) {
      product =
        db.products.find((p) => p.published && p.featured) ||
        db.products.find((p) => p.published);
    }
    if (!product) throw new Error("PRODUCT_NOT_FOUND");

    let finalAmount = product.price;
    let discountAmount = 0;
    let appliedCoupon: string | undefined;

    if (input.couponCode) {
      const evalResult = await validateCouponForPrice(
        input.couponCode,
        product.price
      );
      if (!evalResult.valid) {
        throw new Error(evalResult.reason || "INVALID_COUPON");
      }
      finalAmount = evalResult.finalAmount;
      discountAmount = evalResult.discountAmount;
      appliedCoupon = evalResult.coupon?.code;
    }

    const emailLower = input.email.toLowerCase();
    let user = db.users.find((u) => u.email === emailLower);
    if (!user) {
      user = {
        _id: newDemoId(),
        name: input.name,
        email: emailLower,
        phone: input.phone,
        role: "customer",
        createdAt: new Date().toISOString(),
      };
      db.users.unshift(user);
    } else {
      user.name = input.name;
      user.phone = input.phone;
    }

    const orderNumber = generateOrderNumber();
    const useRazorpay =
      serverEnv.paymentGateway === "razorpay" ||
      (!isCashfreeConfigured() && isRazorpayConfigured());

    let gateway: "razorpay" | "cashfree" = "cashfree";
    let gatewayOrderId = "";
    let paymentSessionId: string | undefined;
    let paymentLinkId: string | undefined;
    let paymentLinkUrl: string | undefined;
    let upiIntentUrl: string | undefined;
    let qrDataUrl: string | undefined;
    let cashfreeEnv: "sandbox" | "production" | undefined;
    let amountPaise = Math.round(finalAmount * 100);
    let isMockGateway = false;

    if (
      useRazorpay &&
      (input.checkoutMode === "payment_link" || input.checkoutMode === "upi_qr")
    ) {
      const link = await createRazorpayPaymentLink({
        orderNumber,
        amountInr: finalAmount,
        description: `${product.title} • Digital Access`,
        customerName: user.name,
        customerEmail: user.email,
        customerPhone: user.phone,
        siteUrl: input.siteUrl,
        upiOnly: input.checkoutMode === "upi_qr",
        notes: {
          orderNumber,
          productId: product._id,
          creatorSlug: matchedCreator?.creatorSlug || "",
        },
      });
      gateway = "razorpay";
      gatewayOrderId = orderNumber;
      paymentLinkId = link.id;
      paymentLinkUrl = link.shortUrl;
      upiIntentUrl = link.upiIntentUrl;
      qrDataUrl = link.qrDataUrl;
      amountPaise = link.amountPaise;
      isMockGateway = link.isMock;
    } else if (useRazorpay) {
      const rzpOrder = await createRazorpayOrder({
        amountInr: finalAmount,
        receipt: orderNumber,
        notes: {
          orderNumber,
          productId: product._id,
          creatorSlug: matchedCreator?.creatorSlug || "",
        },
      });
      gateway = "razorpay";
      gatewayOrderId = rzpOrder.id;
      amountPaise = rzpOrder.amountPaise;
      isMockGateway = rzpOrder.isMock;
    } else {
      const cfOrder = await createCashfreeOrder({
        orderNumber,
        amountInr: finalAmount,
        customerId: user._id,
        customerName: user.name,
        customerEmail: user.email,
        customerPhone: user.phone,
        note: product.title,
        siteUrl: input.siteUrl,
      });
      gateway = "cashfree";
      gatewayOrderId = cfOrder.gatewayOrderId;
      paymentSessionId = cfOrder.paymentSessionId;
      cashfreeEnv = cfOrder.env;
      isMockGateway = cfOrder.isMock;
    }

    const comm = getCreatorCommissionBreakdown(
      finalAmount,
      Boolean(matchedCreator)
    );
    const order = {
      _id: newDemoId(),
      orderNumber,
      user: user._id,
      productId: product._id,
      couponCode: appliedCoupon,
      discountAmount,
      amount: finalAmount,
      currency: "INR",
      paymentGateway: gateway,
      gatewayOrderId,
      paymentSessionId,
      razorpayOrderId: gatewayOrderId,
      paymentLinkId,
      paymentLinkUrl,
      status: "pending" as const,
      creatorId: matchedCreator ? String(matchedCreator._id) : undefined,
      creatorSlug: matchedCreator ? matchedCreator.creatorSlug : undefined,
      sourcePlatform: matchedCreator ? sourcePlatform : "direct",
      gstAmountInr: comm.gstAmount,
      creatorCommissionInr: comm.creatorCommissionInr,
      gatewayFeeInr: comm.gatewayFeeInr,
      netCompanyShareInr: comm.netCompanyShareInr,
      commissionCredited: false,
      createdAt: new Date().toISOString(),
    };
    if (matchedCreator && comm.creatorCommissionInr > 0) {
      const demoCreator = db.creators.find(
        (c) => c._id === String(matchedCreator._id)
      );
      if (demoCreator) {
        demoCreator.stats.pendingCommissionInr = round2(
          demoCreator.stats.pendingCommissionInr + comm.creatorCommissionInr
        );
      }
    }
    db.orders.unshift(order);
    writeDemoDb(db);

    return {
      orderId: order._id,
      orderNumber: order.orderNumber,
      gateway,
      razorpayKeyId: gateway === "razorpay" ? serverEnv.razorpayKeyId : undefined,
      gatewayOrderId,
      razorpayOrderId: gatewayOrderId,
      paymentLinkId,
      paymentLinkUrl,
      upiIntentUrl,
      qrDataUrl,
      paymentSessionId: paymentSessionId || "",
      cashfreeEnv,
      amountInr: order.amount,
      amountPaise,
      discountAmount,
      currency: "INR",
      isMockGateway,
      productTitle: product.title,
      customer: {
        name: user.name,
        email: user.email,
        phone: user.phone,
      },
    };
  }

  let product = /^[a-f0-9]{24}$/i.test(input.productId)
    ? await Product.findById(input.productId)
    : null;
  if (!product || !product.published) {
    product =
      (await Product.findOne({ published: true, featured: true }).sort({
        createdAt: -1,
      })) ||
      (await Product.findOne({ published: true }).sort({ createdAt: -1 }));
  }
  if (!product || !product.published) {
    throw new Error("PRODUCT_NOT_FOUND");
  }

  let finalAmount = product.price;
  let discountAmount = 0;
  let appliedCoupon: string | undefined;

  if (input.couponCode) {
    const evalResult = await validateCouponForPrice(
      input.couponCode,
      product.price
    );
    if (!evalResult.valid) {
      throw new Error(evalResult.reason || "INVALID_COUPON");
    }
    finalAmount = evalResult.finalAmount;
    discountAmount = evalResult.discountAmount;
    appliedCoupon = evalResult.coupon?.code;
  }

  const user = await User.findOneAndUpdate(
    { email: input.email.toLowerCase() },
    {
      $set: { name: input.name, phone: input.phone },
      $setOnInsert: { role: "customer" },
    },
    { upsert: true, new: true }
  );

  const orderNumber = generateOrderNumber();
  const useRazorpay =
    serverEnv.paymentGateway === "razorpay" ||
    (!isCashfreeConfigured() && isRazorpayConfigured());

  let gateway: "razorpay" | "cashfree" = "cashfree";
  let gatewayOrderId = "";
  let paymentSessionId: string | undefined;
  let paymentLinkId: string | undefined;
  let paymentLinkUrl: string | undefined;
  let upiIntentUrl: string | undefined;
  let qrDataUrl: string | undefined;
  let cashfreeEnv: "sandbox" | "production" | undefined;
  let amountPaise = Math.round(finalAmount * 100);
  let isMockGateway = false;

  if (
    useRazorpay &&
    (input.checkoutMode === "payment_link" || input.checkoutMode === "upi_qr")
  ) {
    const link = await createRazorpayPaymentLink({
      orderNumber,
      amountInr: finalAmount,
      description: `${product.title} • Digital Access`,
      customerName: user.name,
      customerEmail: user.email,
      customerPhone: user.phone,
      siteUrl: input.siteUrl,
      upiOnly: input.checkoutMode === "upi_qr",
      notes: {
        orderNumber,
        productId: String(product._id),
        creatorSlug: matchedCreator?.creatorSlug || "",
      },
    });
    gateway = "razorpay";
    gatewayOrderId = orderNumber;
    paymentLinkId = link.id;
    paymentLinkUrl = link.shortUrl;
    upiIntentUrl = link.upiIntentUrl;
    qrDataUrl = link.qrDataUrl;
    amountPaise = link.amountPaise;
    isMockGateway = link.isMock;
  } else if (useRazorpay) {
    const rzpOrder = await createRazorpayOrder({
      amountInr: finalAmount,
      receipt: orderNumber,
      notes: {
        orderNumber,
        productId: String(product._id),
        creatorSlug: matchedCreator?.creatorSlug || "",
      },
    });
    gateway = "razorpay";
    gatewayOrderId = rzpOrder.id;
    amountPaise = rzpOrder.amountPaise;
    isMockGateway = rzpOrder.isMock;
  } else {
    const cfOrder = await createCashfreeOrder({
      orderNumber,
      amountInr: finalAmount,
      customerId: String(user._id),
      customerName: user.name,
      customerEmail: user.email,
      customerPhone: user.phone,
      note: product.title,
      siteUrl: input.siteUrl,
    });
    gateway = "cashfree";
    gatewayOrderId = cfOrder.gatewayOrderId;
    paymentSessionId = cfOrder.paymentSessionId;
    cashfreeEnv = cfOrder.env;
    isMockGateway = cfOrder.isMock;
  }

  const comm = getCreatorCommissionBreakdown(
    finalAmount,
    Boolean(matchedCreator)
  );
  const order = await Order.create({
    orderNumber,
    user: user._id,
    productId: product._id,
    couponCode: appliedCoupon,
    discountAmount,
    amount: finalAmount,
    currency: "INR",
    paymentGateway: gateway,
    gatewayOrderId,
    paymentSessionId,
    razorpayOrderId: gatewayOrderId,
    paymentLinkId,
    paymentLinkUrl,
    status: "pending",
    creatorId: matchedCreator ? matchedCreator._id : undefined,
    creatorSlug: matchedCreator ? matchedCreator.creatorSlug : undefined,
    sourcePlatform: matchedCreator ? sourcePlatform : "direct",
    gstAmountInr: comm.gstAmount,
    creatorCommissionInr: comm.creatorCommissionInr,
    gatewayFeeInr: comm.gatewayFeeInr,
    netCompanyShareInr: comm.netCompanyShareInr,
    commissionCredited: false,
  });

  if (matchedCreator && comm.creatorCommissionInr > 0) {
    await Creator.updateOne(
      { _id: matchedCreator._id },
      { $inc: { "stats.pendingCommissionInr": comm.creatorCommissionInr } }
    );
  }

  return {
    orderId: String(order._id),
    orderNumber: order.orderNumber,
    gateway,
    razorpayKeyId: gateway === "razorpay" ? serverEnv.razorpayKeyId : undefined,
    gatewayOrderId,
    razorpayOrderId: gatewayOrderId,
    paymentLinkId,
    paymentLinkUrl,
    upiIntentUrl,
    qrDataUrl,
    paymentSessionId: paymentSessionId || "",
    cashfreeEnv,
    amountInr: order.amount,
    amountPaise,
    discountAmount,
    currency: "INR",
    isMockGateway,
    productTitle: product.title,
    customer: {
      name: user.name,
      email: user.email,
      phone: user.phone,
    },
  };
}

/**
 * Shared idempotent settlement helper called ONLY after server-side webhook verification.
 */
async function settleOrderPaid(
  gatewayOrderId: string,
  paymentId: string,
  siteUrl?: string
) {
  const conn = await tryConnectDB();

  if (!conn) {
    const db = readDemoDb();
    const order = db.orders.find(
      (o) =>
        o.gatewayOrderId === gatewayOrderId ||
        o.razorpayOrderId === gatewayOrderId ||
        o.orderNumber === gatewayOrderId
    );
    if (!order) return { ok: true, status: "order_not_found_or_refunded" };
    if (order.status === "paid") {
      return {
        ok: true,
        status: "already_paid_idempotent",
        orderNumber: order.orderNumber,
      };
    }
    if (order.status !== "pending" && order.status !== "failed") {
      return { ok: true, status: "order_not_found_or_refunded" };
    }

    order.status = "paid";
    order.paymentId = paymentId;
    order.paidAt = new Date().toISOString();

    if (
      order.creatorId &&
      order.creatorCommissionInr &&
      order.creatorCommissionInr > 0 &&
      !order.commissionCredited
    ) {
      const creator = db.creators.find((c) => c._id === order.creatorId);
      if (creator) {
        creator.stats.totalSalesCount += 1;
        if (order.sourcePlatform === "instagram") creator.stats.instagramSales += 1;
        else if (order.sourcePlatform === "facebook") creator.stats.facebookSales += 1;
        else if (order.sourcePlatform === "youtube") creator.stats.youtubeSales += 1;
        else creator.stats.directSales += 1;

        creator.stats.totalEarningsInr = round2(
          creator.stats.totalEarningsInr + order.creatorCommissionInr
        );
        creator.stats.availableBalanceInr = round2(
          creator.stats.availableBalanceInr + order.creatorCommissionInr
        );
        creator.stats.pendingCommissionInr = round2(
          Math.max(0, creator.stats.pendingCommissionInr - order.creatorCommissionInr)
        );
      }
      order.commissionCredited = true;
    }

    if (order.couponCode) {
      const coupon = db.coupons.find((c) => c.code === order.couponCode);
      if (coupon) coupon.usedCount += 1;
    }

    const rawMagicToken = generateOpaqueToken(32);
    const tokenHash = sha256(rawMagicToken);
    const existingGrant = db.accessGrants.find((g) => g.orderId === order._id);
    if (!existingGrant) {
      db.accessGrants.push({
        _id: newDemoId(),
        userId: order.user,
        productId: order.productId,
        orderId: order._id,
        tokenHash,
        activeSessions: [],
        maxDevices: serverEnv.maxDevicesPerOrder,
        lastPage: 1,
        revoked: false,
        createdAt: new Date().toISOString(),
      });
    } else {
      existingGrant.tokenHash = tokenHash;
      existingGrant.revoked = false;
    }
    writeDemoDb(db);

    const user = db.users.find((u) => u._id === order.user);
    const product = db.products.find((p) => p._id === order.productId);
    if (user && product) {
      const baseSite = (siteUrl || brandConfig.siteUrl).replace(/\/+$/, "");
      const accessUrl = `${baseSite}/access/${rawMagicToken}`;
      await sendOrderConfirmationEmail({
        to: user.email,
        customerName: user.name,
        productTitle: product.title,
        orderNumber: order.orderNumber,
        amountInr: order.amount,
        accessUrl,
      }).catch((err) => console.error("Confirmation email failed:", err));
    }

    return {
      ok: true,
      status: "paid_and_granted",
      orderNumber: order.orderNumber,
    };
  }

  const updatedOrder = await Order.findOneAndUpdate(
    {
      $or: [{ gatewayOrderId }, { razorpayOrderId: gatewayOrderId }],
      status: { $in: ["pending", "failed"] },
    },
    {
      $set: {
        status: "paid",
        paymentId,
        paidAt: new Date(),
      },
    },
    { new: true }
  );

  if (!updatedOrder) {
    const existing = await Order.findOne({
      $or: [{ gatewayOrderId }, { razorpayOrderId: gatewayOrderId }],
    });
    if (existing?.status === "paid") {
      return {
        ok: true,
        status: "already_paid_idempotent",
        orderNumber: existing.orderNumber,
      };
    }
    return { ok: true, status: "order_not_found_or_refunded" };
  }

  if (updatedOrder.couponCode) {
    await Coupon.updateOne(
      { code: updatedOrder.couponCode },
      { $inc: { usedCount: 1 } }
    );
  }

  if (
    updatedOrder.creatorId &&
    updatedOrder.creatorCommissionInr &&
    updatedOrder.creatorCommissionInr > 0 &&
    !updatedOrder.commissionCredited
  ) {
    const creditedFlag = await Order.findOneAndUpdate(
      { _id: updatedOrder._id, commissionCredited: { $ne: true } },
      { $set: { commissionCredited: true } }
    );
    if (creditedFlag) {
      const platField =
        updatedOrder.sourcePlatform === "instagram"
          ? "stats.instagramSales"
          : updatedOrder.sourcePlatform === "facebook"
            ? "stats.facebookSales"
            : updatedOrder.sourcePlatform === "youtube"
              ? "stats.youtubeSales"
              : "stats.directSales";
      const creatorDoc = await Creator.findByIdAndUpdate(
        updatedOrder.creatorId,
        {
          $inc: {
            "stats.totalSalesCount": 1,
            [platField]: 1,
            "stats.totalEarningsInr": updatedOrder.creatorCommissionInr,
            "stats.availableBalanceInr": updatedOrder.creatorCommissionInr,
            "stats.pendingCommissionInr": -updatedOrder.creatorCommissionInr,
          },
        },
        { new: true }
      );
      if (creatorDoc && creatorDoc.stats.pendingCommissionInr < 0) {
        await Creator.updateOne(
          { _id: creatorDoc._id },
          { $set: { "stats.pendingCommissionInr": 0 } }
        );
      }
    }
  }

  const rawMagicToken = generateOpaqueToken(32);
  const tokenHash = sha256(rawMagicToken);

  const existingGrant = await AccessGrant.findOne({
    orderId: updatedOrder._id,
  });

  if (!existingGrant) {
    await AccessGrant.create({
      userId: updatedOrder.user,
      productId: updatedOrder.productId,
      orderId: updatedOrder._id,
      tokenHash,
      maxDevices: serverEnv.maxDevicesPerOrder,
      lastPage: 1,
      revoked: false,
    });
  } else {
    existingGrant.tokenHash = tokenHash;
    existingGrant.revoked = false;
    await existingGrant.save();
  }

  const [user, product] = await Promise.all([
    User.findById(updatedOrder.user),
    Product.findById(updatedOrder.productId),
  ]);

  if (user && product) {
    const baseSite = (siteUrl || brandConfig.siteUrl).replace(/\/+$/, "");
    const accessUrl = `${baseSite}/access/${rawMagicToken}`;
    await sendOrderConfirmationEmail({
      to: user.email,
      customerName: user.name,
      productTitle: product.title,
      orderNumber: updatedOrder.orderNumber,
      amountInr: updatedOrder.amount,
      accessUrl,
    }).catch((err) => console.error("Confirmation email failed:", err));
  }

  return {
    ok: true,
    status: "paid_and_granted",
    orderNumber: updatedOrder.orderNumber,
  };
}

async function markOrderFailed(gatewayOrderId: string) {
  const conn = await tryConnectDB();
  if (!conn) {
    const db = readDemoDb();
    const order = db.orders.find(
      (o) =>
        (o.gatewayOrderId === gatewayOrderId ||
          o.razorpayOrderId === gatewayOrderId) &&
        o.status === "pending"
    );
    if (order) {
      order.status = "failed";
      writeDemoDb(db);
    }
    return { ok: true, status: "marked_failed" };
  }

  await Order.updateOne(
    {
      $or: [{ gatewayOrderId }, { razorpayOrderId: gatewayOrderId }],
      status: "pending",
    },
    { $set: { status: "failed" } }
  );
  return { ok: true, status: "marked_failed" };
}

async function markOrderRefundedByGateway(gatewayOrderId: string) {
  const conn = await tryConnectDB();
  if (!conn) {
    const db = readDemoDb();
    const order = db.orders.find(
      (o) =>
        (o.gatewayOrderId === gatewayOrderId ||
          o.razorpayOrderId === gatewayOrderId ||
          o.paymentId === gatewayOrderId) &&
        o.status === "paid"
    );
    if (order) {
      order.status = "refunded";
      order.refundedAt = new Date().toISOString();
      const grant = db.accessGrants.find((g) => g.orderId === order._id);
      if (grant) {
        grant.revoked = true;
        grant.activeSessions = [];
      }
      writeDemoDb(db);
    }
    return { ok: true, status: "refund_processed" };
  }

  const order = await Order.findOneAndUpdate(
    {
      $or: [
        { gatewayOrderId },
        { razorpayOrderId: gatewayOrderId },
        { paymentId: gatewayOrderId },
      ],
      status: "paid",
    },
    { $set: { status: "refunded", refundedAt: new Date() } },
    { new: true }
  );
  if (order) {
    await revokeAccessForOrder(String(order._id));
  }
  return { ok: true, status: "refund_processed" };
}

interface CashfreeWebhookPayload {
  type?: string;
  data?: {
    order?: {
      order_id?: string;
      order_amount?: number;
    };
    payment?: {
      cf_payment_id?: string | number;
      payment_status?: string;
    };
    refund?: {
      cf_refund_id?: string | number;
      refund_status?: string;
      order_id?: string;
    };
  };
}

/**
 * Processes Cashfree PG v3 webhooks idempotently.
 * ONLY source of truth for marking Cashfree orders as "paid".
 */
export async function processCashfreeWebhook(
  rawBody: string,
  timestamp: string,
  signature: string
): Promise<{ ok: boolean; status: string; orderNumber?: string }> {
  if (!verifyCashfreeWebhookSignature(rawBody, timestamp, signature)) {
    throw new Error("INVALID_WEBHOOK_SIGNATURE");
  }

  let body: CashfreeWebhookPayload;
  try {
    body = JSON.parse(rawBody) as CashfreeWebhookPayload;
  } catch {
    throw new Error("INVALID_WEBHOOK_JSON");
  }

  const eventType = body.type || "";
  const gatewayOrderId =
    body.data?.order?.order_id || body.data?.refund?.order_id || "";
  const paymentId = body.data?.payment?.cf_payment_id
    ? String(body.data.payment.cf_payment_id)
    : `cf_pay_${Date.now()}`;

  if (
    eventType === "PAYMENT_SUCCESS_WEBHOOK" &&
    (!body.data?.payment?.payment_status ||
      body.data.payment.payment_status === "SUCCESS")
  ) {
    if (!gatewayOrderId) {
      return { ok: true, status: "ignored_missing_order_id" };
    }
    return settleOrderPaid(gatewayOrderId, paymentId);
  }

  if (
    eventType === "PAYMENT_FAILED_WEBHOOK" ||
    eventType === "PAYMENT_USER_DROPPED_WEBHOOK"
  ) {
    if (gatewayOrderId) {
      return markOrderFailed(gatewayOrderId);
    }
    return { ok: true, status: "marked_failed" };
  }

  if (
    eventType === "REFUND_STATUS_WEBHOOK" &&
    body.data?.refund?.refund_status === "SUCCESS"
  ) {
    if (gatewayOrderId) {
      return markOrderRefundedByGateway(gatewayOrderId);
    }
    return { ok: true, status: "refund_processed" };
  }

  return { ok: true, status: `ignored_${eventType}` };
}

/**
 * Verifies a Razorpay Checkout response server-side (HMAC signature + Razorpay Payments API)
 * and idempotently settles the order.
 */
export async function verifyRazorpayCheckoutPayment(params: {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  siteUrl?: string;
}): Promise<{ ok: boolean; status: string; orderNumber?: string }> {
  const conn = await tryConnectDB();
  let orderNumber = "";
  let orderAmount = 0;
  let currentStatus = "pending";

  if (!conn) {
    const db = readDemoDb();
    const order = db.orders.find(
      (o) =>
        o.gatewayOrderId === params.razorpayOrderId ||
        o.razorpayOrderId === params.razorpayOrderId
    );
    if (!order) throw new Error("ORDER_NOT_FOUND");
    orderNumber = order.orderNumber;
    orderAmount = order.amount;
    currentStatus = order.status;
  } else {
    const order = await Order.findOne({
      $or: [
        { gatewayOrderId: params.razorpayOrderId },
        { razorpayOrderId: params.razorpayOrderId },
      ],
    }).lean();
    if (!order) throw new Error("ORDER_NOT_FOUND");
    orderNumber = order.orderNumber;
    orderAmount = order.amount;
    currentStatus = order.status;
  }

  if (currentStatus === "paid") {
    return { ok: true, status: "paid", orderNumber };
  }

  const verified = await verifyRazorpayOrderPayment({
    orderId: params.razorpayOrderId,
    paymentId: params.razorpayPaymentId,
    signature: params.razorpaySignature,
    expectedAmountInr: orderAmount,
  });

  if (!verified.verified) {
    throw new Error(verified.reason || "INVALID_PAYMENT_SIGNATURE");
  }

  return settleOrderPaid(
    params.razorpayOrderId,
    params.razorpayPaymentId,
    params.siteUrl
  );
}

/**
 * Verifies a pending Razorpay or Cashfree order directly against the payment
 * gateway's server-to-server API and settles it idempotently if PAID.
 */
export async function reconcilePendingOrder(
  orderRef: string,
  siteUrl?: string
): Promise<{
  checked: boolean;
  status: "pending" | "paid" | "failed" | "refunded" | "not_found";
}> {
  if (!orderRef) {
    return { checked: false, status: "pending" };
  }

  const conn = await tryConnectDB();
  let orderGatewayId = "";
  let paymentLinkId = "";
  let orderAmount = 0;
  let currentStatus: "pending" | "paid" | "failed" | "refunded" = "pending";
  let gatewayName: string = "cashfree";

  if (!conn) {
    const db = readDemoDb();
    const order = db.orders.find(
      (o) =>
        o.gatewayOrderId === orderRef ||
        o.razorpayOrderId === orderRef ||
        o.paymentLinkId === orderRef ||
        o.orderNumber === orderRef
    );
    if (!order) return { checked: false, status: "not_found" };
    currentStatus = order.status;
    gatewayName = order.paymentGateway || "cashfree";
    orderGatewayId = order.gatewayOrderId || order.razorpayOrderId || order.orderNumber;
    paymentLinkId = order.paymentLinkId || "";
    orderAmount = order.amount;
  } else {
    const order = await Order.findOne({
      $or: [
        { gatewayOrderId: orderRef },
        { razorpayOrderId: orderRef },
        { paymentLinkId: orderRef },
        { orderNumber: orderRef },
      ],
    }).lean();
    if (!order) return { checked: false, status: "not_found" };
    currentStatus = order.status;
    gatewayName = order.paymentGateway || "cashfree";
    orderGatewayId = order.gatewayOrderId || order.razorpayOrderId || order.orderNumber;
    paymentLinkId = order.paymentLinkId || "";
    orderAmount = order.amount;
  }

  if (currentStatus !== "pending") {
    return { checked: false, status: currentStatus };
  }

  if (gatewayName === "razorpay" && paymentLinkId && isRazorpayConfigured()) {
    const plStatus = await checkRazorpayPaymentLinkStatus(
      paymentLinkId,
      orderAmount
    );
    if (!plStatus.ok) return { checked: false, status: "pending" };
    if (plStatus.status === "paid") {
      await settleOrderPaid(
        orderGatewayId,
        plStatus.paymentId || `plink_${paymentLinkId}`,
        siteUrl
      );
      return { checked: true, status: "paid" };
    }
    return { checked: true, status: "pending" };
  }

  if (gatewayName === "razorpay" && orderGatewayId && isRazorpayConfigured()) {
    const rzpStatus = await checkRazorpayOrderStatus(orderGatewayId, orderAmount);
    if (!rzpStatus.ok) return { checked: false, status: "pending" };
    if (rzpStatus.status === "paid") {
      await settleOrderPaid(
        orderGatewayId,
        rzpStatus.paymentId || `rzp_${orderGatewayId}`,
        siteUrl
      );
      return { checked: true, status: "paid" };
    }
    return { checked: true, status: "pending" };
  }

  if (gatewayName !== "cashfree" || !orderGatewayId || !isCashfreeConfigured()) {
    return { checked: false, status: "pending" };
  }

  const cfStatus = await fetchCashfreeOrderStatus(orderGatewayId);
  if (!cfStatus.ok) {
    return { checked: false, status: "pending" };
  }

  if (
    cfStatus.orderStatus === "PAID" &&
    Number(cfStatus.orderAmount ?? 0) >= Number(orderAmount) - 0.01
  ) {
    await settleOrderPaid(
      orderGatewayId,
      cfStatus.paymentId || `cf_${orderGatewayId}`,
      siteUrl
    );
    return { checked: true, status: "paid" };
  }

  if (
    cfStatus.orderStatus === "EXPIRED" ||
    cfStatus.orderStatus === "TERMINATED"
  ) {
    await markOrderFailed(orderGatewayId);
    return { checked: true, status: "failed" };
  }

  return { checked: true, status: "pending" };
}

export const reconcilePendingCashfreeOrder = reconcilePendingOrder;

interface RazorpayWebhookPayload {
  event: string;
  payload?: {
    payment?: {
      entity?: { id?: string; order_id?: string; notes?: Record<string, string> };
    };
    order?: { entity?: { id?: string; notes?: Record<string, string> } };
    payment_link?: {
      entity?: { id?: string; reference_id?: string; notes?: Record<string, string> };
    };
    refund?: { entity?: { payment_id?: string } };
  };
}

export async function processRazorpayWebhook(
  rawBody: string,
  signature: string
): Promise<{ ok: boolean; status: string; orderNumber?: string }> {
  if (!verifyRazorpayWebhookSignature(rawBody, signature)) {
    throw new Error("INVALID_WEBHOOK_SIGNATURE");
  }

  let body: RazorpayWebhookPayload;
  try {
    body = JSON.parse(rawBody) as RazorpayWebhookPayload;
  } catch {
    throw new Error("INVALID_WEBHOOK_JSON");
  }

  const event = body.event;
  const paymentEntity = body.payload?.payment?.entity;
  const orderEntity = body.payload?.order?.entity;
  const paymentLinkEntity = body.payload?.payment_link?.entity;
  const refundEntity = body.payload?.refund?.entity;

  if (
    event === "payment.captured" ||
    event === "order.paid" ||
    event === "payment_link.paid"
  ) {
    const gatewayOrderId =
      paymentLinkEntity?.reference_id ||
      paymentLinkEntity?.notes?.orderNumber ||
      paymentEntity?.notes?.orderNumber ||
      paymentEntity?.order_id ||
      orderEntity?.id;
    const paymentId = paymentEntity?.id || `pay_webhook_${Date.now()}`;
    if (!gatewayOrderId) return { ok: true, status: "ignored_missing_order_id" };
    return settleOrderPaid(gatewayOrderId, paymentId);
  }

  if (event === "payment.failed") {
    const gatewayOrderId = paymentEntity?.order_id;
    if (gatewayOrderId) return markOrderFailed(gatewayOrderId);
    return { ok: true, status: "marked_failed" };
  }

  if (event === "refund.created" || event === "refund.processed") {
    const paymentId = refundEntity?.payment_id || paymentEntity?.id;
    if (paymentId) return markOrderRefundedByGateway(paymentId);
    return { ok: true, status: "refund_processed" };
  }

  return { ok: true, status: `ignored_${event}` };
}

export async function revokeAccessForOrder(orderId: string) {
  await AccessGrant.updateOne(
    { orderId },
    { $set: { revoked: true, activeSessions: [] } }
  );
}

export async function markOrderRefundedByAdmin(orderId: string) {
  const conn = await tryConnectDB();
  if (!conn) {
    const db = readDemoDb();
    const order = db.orders.find((o) => o._id === orderId);
    if (!order) throw new Error("ORDER_NOT_FOUND");
    if (order.status === "refunded") return order;
    order.status = "refunded";
    order.refundedAt = new Date().toISOString();
    if (order.commissionCredited && order.creatorId && order.creatorCommissionInr) {
      const creator = db.creators.find((c) => c._id === order.creatorId);
      if (creator) {
        creator.stats.totalSalesCount = Math.max(0, creator.stats.totalSalesCount - 1);
        creator.stats.totalEarningsInr = round2(
          Math.max(0, creator.stats.totalEarningsInr - order.creatorCommissionInr)
        );
        creator.stats.availableBalanceInr = round2(
          Math.max(0, creator.stats.availableBalanceInr - order.creatorCommissionInr)
        );
      }
      order.commissionCredited = false;
    }
    const grant = db.accessGrants.find((g) => g.orderId === order._id);
    if (grant) {
      grant.revoked = true;
      grant.activeSessions = [];
    }
    writeDemoDb(db);

    const user = db.users.find((u) => u._id === order.user);
    const product = db.products.find((p) => p._id === order.productId);
    if (user && product) {
      await sendRefundNoticeEmail({
        to: user.email,
        customerName: user.name,
        productTitle: product.title,
        orderNumber: order.orderNumber,
        amountInr: order.amount,
      }).catch((err) => console.error("Refund email error:", err));
    }
    return order;
  }

  const order = await Order.findById(orderId);
  if (!order) throw new Error("ORDER_NOT_FOUND");
  if (order.status === "refunded") return order;

  if (order.paymentGateway === "cashfree" && isCashfreeConfigured()) {
    try {
      await createCashfreeRefund({
        gatewayOrderId: order.gatewayOrderId,
        refundAmountInr: order.amount,
        refundId: `ref_${order.orderNumber}_${Date.now()}`,
      });
    } catch (err) {
      console.error("Cashfree refund API warning:", err);
    }
  } else if (
    order.paymentId &&
    isRazorpayConfigured() &&
    !order.paymentId.startsWith("pay_mock")
  ) {
    try {
      const rp = getRazorpayClient();
      await rp.payments.refund(order.paymentId, {
        amount: Math.round(order.amount * 100),
      });
    } catch (err) {
      console.error("Razorpay refund API warning:", err);
    }
  }

  order.status = "refunded";
  order.refundedAt = new Date();
  if (order.commissionCredited && order.creatorId && order.creatorCommissionInr) {
    order.commissionCredited = false;
    const updatedCreator = await Creator.findByIdAndUpdate(
      order.creatorId,
      {
        $inc: {
          "stats.totalSalesCount": -1,
          "stats.totalEarningsInr": -order.creatorCommissionInr,
          "stats.availableBalanceInr": -order.creatorCommissionInr,
        },
      },
      { new: true }
    );
    if (updatedCreator) {
      if (
        updatedCreator.stats.totalSalesCount < 0 ||
        updatedCreator.stats.totalEarningsInr < 0 ||
        updatedCreator.stats.availableBalanceInr < 0
      ) {
        await Creator.updateOne(
          { _id: updatedCreator._id },
          {
            $set: {
              "stats.totalSalesCount": Math.max(0, updatedCreator.stats.totalSalesCount),
              "stats.totalEarningsInr": Math.max(0, updatedCreator.stats.totalEarningsInr),
              "stats.availableBalanceInr": Math.max(0, updatedCreator.stats.availableBalanceInr),
            },
          }
        );
      }
    }
  }
  await order.save();

  await revokeAccessForOrder(String(order._id));

  const [user, product] = await Promise.all([
    User.findById(order.user),
    Product.findById(order.productId),
  ]);

  if (user && product) {
    await sendRefundNoticeEmail({
      to: user.email,
      customerName: user.name,
      productTitle: product.title,
      orderNumber: order.orderNumber,
      amountInr: order.amount,
    }).catch((err) => console.error("Refund email error:", err));
  }

  return order;
}

export async function reissueAccessLinkForOrder(orderId: string) {
  const conn = await tryConnectDB();
  if (!conn) {
    const db = readDemoDb();
    const order = db.orders.find((o) => o._id === orderId);
    if (!order || order.status !== "paid") {
      throw new Error("ORDER_NOT_ELIGIBLE");
    }
    const rawMagicToken = generateOpaqueToken(32);
    const tokenHash = sha256(rawMagicToken);
    let grant = db.accessGrants.find((g) => g.orderId === order._id);
    if (!grant) {
      grant = {
        _id: newDemoId(),
        userId: order.user,
        productId: order.productId,
        orderId: order._id,
        tokenHash,
        activeSessions: [],
        maxDevices: serverEnv.maxDevicesPerOrder,
        lastPage: 1,
        revoked: false,
        createdAt: new Date().toISOString(),
      };
      db.accessGrants.push(grant);
    } else {
      grant.tokenHash = tokenHash;
      grant.revoked = false;
    }
    writeDemoDb(db);

    const user = db.users.find((u) => u._id === order.user);
    const product = db.products.find((p) => p._id === order.productId);
    if (!user || !product) throw new Error("RELATED_RECORD_MISSING");
    const accessUrl = `${brandConfig.siteUrl.replace(/\/+$/, "")}/access/${rawMagicToken}`;
    await sendOrderConfirmationEmail({
      to: user.email,
      customerName: user.name,
      productTitle: product.title,
      orderNumber: order.orderNumber,
      amountInr: order.amount,
      accessUrl,
    });
    return { ok: true, accessUrl };
  }

  const order = await Order.findById(orderId);
  if (!order || order.status !== "paid") {
    throw new Error("ORDER_NOT_ELIGIBLE");
  }

  const rawMagicToken = generateOpaqueToken(32);
  const tokenHash = sha256(rawMagicToken);

  await AccessGrant.findOneAndUpdate(
    { orderId: order._id },
    {
      $set: { tokenHash, revoked: false },
      $setOnInsert: {
        userId: order.user,
        productId: order.productId,
        maxDevices: serverEnv.maxDevicesPerOrder,
        lastPage: 1,
      },
    },
    { upsert: true, new: true }
  );

  const [user, product] = await Promise.all([
    User.findById(order.user),
    Product.findById(order.productId),
  ]);

  if (!user || !product) throw new Error("RELATED_RECORD_MISSING");

  const accessUrl = `${brandConfig.siteUrl.replace(/\/+$/, "")}/access/${rawMagicToken}`;
  await sendOrderConfirmationEmail({
    to: user.email,
    customerName: user.name,
    productTitle: product.title,
    orderNumber: order.orderNumber,
    amountInr: order.amount,
    accessUrl,
  });

  return { ok: true, accessUrl };
}
