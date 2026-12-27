import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { tryConnectDB } from "@/server/lib/db";
import { readDemoDb, writeDemoDb } from "@/server/lib/demo-store";
import {
  generateOpaqueToken,
  sha256,
  verifySignedPayload,
} from "@/server/lib/crypto";
import { resolveSiteOrigin, serverEnv } from "@/server/lib/env";
import { checkRateLimit, getClientIp } from "@/server/lib/rate-limit";
import { claimSessionSchema } from "@/server/lib/validation";
import { AccessGrant, Order } from "@/server/models";
import {
  createReaderSessionToken,
  READER_COOKIE_NAME,
} from "@/server/services/auth.service";

export async function POST(req: Request) {
  const rl = checkRateLimit(`claim-session:${getClientIp(req)}`, 20, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  const body = await req.json();
  const parsed = claimSessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid orderId" }, { status: 400 });
  }
  const orderRef = parsed.data.gatewayOrderId || parsed.data.razorpayOrderId || "";
  if (!orderRef) {
    return NextResponse.json({ error: "Missing orderId" }, { status: 400 });
  }

  const cookieStore = await cookies();
  const pendingCookie = cookieStore.get("sovereign_pending_order")?.value;
  const verified = pendingCookie
    ? verifySignedPayload<{ gatewayOrderId?: string; razorpayOrderId?: string }>(
        pendingCookie,
        serverEnv.appSecret
      )
    : null;

  const pendingMatchId = verified?.gatewayOrderId || verified?.razorpayOrderId;
  if (!pendingMatchId || pendingMatchId !== orderRef) {
    return NextResponse.json({ error: "Session mismatch" }, { status: 403 });
  }

  const sessionId = generateOpaqueToken(16);
  const ipHash = sha256(getClientIp(req)).slice(0, 16);
  const userAgent = (req.headers.get("user-agent") || "Browser").slice(0, 140);

  const conn = await tryConnectDB();
  let grantId = "";

  if (!conn) {
    const db = readDemoDb();
    const order = db.orders.find(
      (o) =>
        o.gatewayOrderId === orderRef ||
        o.razorpayOrderId === orderRef ||
        o.orderNumber === orderRef
    );
    if (!order || order.status !== "paid") {
      return NextResponse.json(
        { error: "Order is not verified as paid yet" },
        { status: 409 }
      );
    }
    const grant = db.accessGrants.find(
      (g) => g.orderId === order._id && !g.revoked
    );
    if (!grant) {
      return NextResponse.json({ error: "Access grant missing" }, { status: 404 });
    }
    if (grant.activeSessions.length >= grant.maxDevices) {
      grant.activeSessions.shift();
    }
    grant.activeSessions.push({
      sessionId,
      userAgent,
      ipHash,
      lastSeenAt: new Date().toISOString(),
      createdAt: new Date().toISOString(),
    });
    writeDemoDb(db);
    grantId = grant._id;
  } else {
    const order = await Order.findOne({
      $or: [
        { gatewayOrderId: orderRef },
        { razorpayOrderId: orderRef },
        { orderNumber: orderRef },
      ],
    });
    if (!order || order.status !== "paid") {
      return NextResponse.json(
        { error: "Order is not verified as paid yet" },
        { status: 409 }
      );
    }

    const grant = await AccessGrant.findOne({
      orderId: order._id,
      revoked: false,
    });
    if (!grant) {
      return NextResponse.json({ error: "Access grant missing" }, { status: 404 });
    }

    if (grant.activeSessions.length >= grant.maxDevices) {
      grant.activeSessions.shift();
    }
    grant.activeSessions.push({
      sessionId,
      userAgent,
      ipHash,
      lastSeenAt: new Date(),
      createdAt: new Date(),
    });
    await grant.save();
    grantId = String(grant._id);
  }

  const { isHttps } = resolveSiteOrigin(req);
  const readerCookie = createReaderSessionToken(grantId, sessionId);
  const res = NextResponse.json({ ok: true, redirectTo: "/read" });
  res.cookies.set(READER_COOKIE_NAME, readerCookie, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  res.cookies.delete("sovereign_pending_order");
  return res;
}
