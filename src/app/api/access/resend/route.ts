import { NextResponse } from "next/server";
import { tryConnectDB } from "@/server/lib/db";
import { newDemoId, readDemoDb, writeDemoDb } from "@/server/lib/demo-store";
import { checkRateLimit, getClientIp } from "@/server/lib/rate-limit";
import { resendAccessSchema } from "@/server/lib/validation";
import { Order, Product, User, AccessGrant } from "@/server/models";
import { generateOpaqueToken, sha256 } from "@/server/lib/crypto";
import { resolveSiteOrigin, serverEnv } from "@/server/lib/env";
import {
  diagnoseEmailDeliveryError,
  sendAccessResendEmail,
  sendPasswordResetEmail,
} from "@/server/services/email.service";

async function sendAccessLinkOrError(params: {
  to: string;
  customerName: string;
  productTitle: string;
  orderNumber: string;
  accessUrl: string;
  mode: "magic" | "forgot_password";
}): Promise<NextResponse | null> {
  try {
    if (params.mode === "forgot_password") {
      await sendPasswordResetEmail({
        to: params.to,
        customerName: params.customerName,
        accountLabel: "Book Reader Account",
        resetUrl: params.accessUrl,
      });
    } else {
      await sendAccessResendEmail({
        to: params.to,
        customerName: params.customerName,
        productTitle: params.productTitle,
        orderNumber: params.orderNumber,
        accessUrl: params.accessUrl,
      });
    }
    return null;
  } catch (mailErr) {
    console.error("Resend/reset access email failed:", mailErr);
    return NextResponse.json(
      { error: diagnoseEmailDeliveryError(mailErr) },
      { status: 502 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`resend:${ip}`, 5, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many access requests. Please wait 15 minutes." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await req.json();
    const parsed = resendAccessSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email" },
        { status: 400 }
      );
    }

    const { mode } = parsed.data;
    const { siteUrl } = resolveSiteOrigin(req);
    const conn = await tryConnectDB();
    if (!conn) {
      const db = readDemoDb();
      const user = db.users.find((u) => u.email === parsed.data.email);
      if (user) {
        const paidOrder = db.orders.find(
          (o) => o.user === user._id && o.status === "paid"
        );
        if (paidOrder) {
          const product = db.products.find((p) => p._id === paidOrder.productId);
          const rawToken = generateOpaqueToken(32);
          const tokenHash = sha256(rawToken);
          const grant = db.accessGrants.find((g) => g.orderId === paidOrder._id);
          if (!grant) {
            db.accessGrants.push({
              _id: newDemoId(),
              userId: user._id,
              productId: paidOrder.productId,
              orderId: paidOrder._id,
              tokenHash,
              activeSessions: [],
              maxDevices: serverEnv.maxDevicesPerOrder,
              lastPage: 1,
              revoked: false,
              createdAt: new Date().toISOString(),
            });
          } else {
            grant.tokenHash = tokenHash;
            grant.revoked = false;
          }
          writeDemoDb(db);
          if (product) {
            const suffix = mode === "forgot_password" ? "?reset=1" : "";
            const accessUrl = `${siteUrl.replace(/\/+$/, "")}/access/${rawToken}${suffix}`;
            const mailErrorRes = await sendAccessLinkOrError({
              to: user.email,
              customerName: user.name,
              productTitle: product.title,
              orderNumber: paidOrder.orderNumber,
              accessUrl,
              mode,
            });
            if (mailErrorRes) return mailErrorRes;
          }
        }
      }
      return NextResponse.json({
        ok: true,
        message:
          mode === "forgot_password"
            ? "If a verified purchase exists for that email, a password reset link has been sent to your inbox."
            : "If a verified purchase exists for that email, a fresh private reader link has been sent.",
      });
    }

    const user = await User.findOne({ email: parsed.data.email });
    if (user) {
      const paidOrder = await Order.findOne({
        user: user._id,
        status: "paid",
      }).sort({ createdAt: -1 });

      if (paidOrder) {
        const product = await Product.findById(paidOrder.productId);
        const rawToken = generateOpaqueToken(32);
        const tokenHash = sha256(rawToken);

        await AccessGrant.findOneAndUpdate(
          { orderId: paidOrder._id },
          {
            $set: { tokenHash, revoked: false },
            $setOnInsert: {
              userId: user._id,
              productId: paidOrder.productId,
              maxDevices: serverEnv.maxDevicesPerOrder,
              lastPage: 1,
            },
          },
          { upsert: true }
        );

        if (product) {
          const suffix = mode === "forgot_password" ? "?reset=1" : "";
          const accessUrl = `${siteUrl.replace(/\/+$/, "")}/access/${rawToken}${suffix}`;
          const mailErrorRes = await sendAccessLinkOrError({
            to: user.email,
            customerName: user.name,
            productTitle: product.title,
            orderNumber: paidOrder.orderNumber,
            accessUrl,
            mode,
          });
          if (mailErrorRes) return mailErrorRes;
        }
      }
    }

    return NextResponse.json({
      ok: true,
      message:
        mode === "forgot_password"
          ? "If a verified purchase exists for that email, a password reset link has been sent to your inbox."
          : "If a verified purchase exists for that email, a fresh private reader link has been sent.",
    });
  } catch {
    return NextResponse.json(
      { error: "Unable to process request" },
      { status: 500 }
    );
  }
}
