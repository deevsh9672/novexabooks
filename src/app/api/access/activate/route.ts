import { NextResponse } from "next/server";
import { tryConnectDB } from "@/server/lib/db";
import { readDemoDb, writeDemoDb } from "@/server/lib/demo-store";
import { generateOpaqueToken, sha256 } from "@/server/lib/crypto";
import { resolveSiteOrigin } from "@/server/lib/env";
import { checkRateLimit, getClientIp } from "@/server/lib/rate-limit";
import { activateAccessSchema } from "@/server/lib/validation";
import { AccessGrant, Order, User } from "@/server/models";
import {
  createReaderSessionToken,
  READER_COOKIE_NAME,
} from "@/server/services/auth.service";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`activate:${ip}`, 20, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many activation attempts" },
      { status: 429 }
    );
  }

  const body = await req.json();
  const parsed = activateAccessSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid access token" }, { status: 400 });
  }
  const { token, evictOldest } = parsed.data;

  const tokenHash = sha256(token);
  const sessionId = generateOpaqueToken(16);
  const ipHash = sha256(ip).slice(0, 16);
  const userAgent = (req.headers.get("user-agent") || "Browser").slice(0, 140);

  const conn = await tryConnectDB();
  let grantId = "";
  let hasPassword = false;
  let userEmail = "";

  if (!conn) {
    const db = readDemoDb();
    const grant = db.accessGrants.find((g) => g.tokenHash === tokenHash);
    if (!grant || grant.revoked) {
      return NextResponse.json(
        { error: "This access link is invalid or has been revoked." },
        { status: 404 }
      );
    }
    const order = db.orders.find((o) => o._id === grant.orderId);
    if (!order || order.status !== "paid") {
      return NextResponse.json(
        { error: "Order is not active or has been refunded." },
        { status: 403 }
      );
    }
    if (grant.activeSessions.length >= grant.maxDevices) {
      if (!evictOldest) {
        return NextResponse.json(
          {
            error: "DEVICE_LIMIT_REACHED",
            maxDevices: grant.maxDevices,
            activeCount: grant.activeSessions.length,
          },
          { status: 409 }
        );
      }
      grant.activeSessions.sort(
        (a, b) =>
          new Date(a.lastSeenAt).getTime() - new Date(b.lastSeenAt).getTime()
      );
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
    const user = db.users.find((u) => u._id === grant.userId);
    hasPassword = Boolean(user?.passwordHash);
    userEmail = user?.email || "";
  } else {
    const grant = await AccessGrant.findOne({ tokenHash });
    if (!grant || grant.revoked) {
      return NextResponse.json(
        { error: "This access link is invalid or has been revoked." },
        { status: 404 }
      );
    }

    const order = await Order.findById(grant.orderId);
    if (!order || order.status !== "paid") {
      return NextResponse.json(
        { error: "Order is not active or has been refunded." },
        { status: 403 }
      );
    }

    if (grant.activeSessions.length >= grant.maxDevices) {
      if (!evictOldest) {
        return NextResponse.json(
          {
            error: "DEVICE_LIMIT_REACHED",
            maxDevices: grant.maxDevices,
            activeCount: grant.activeSessions.length,
          },
          { status: 409 }
        );
      }
      grant.activeSessions.sort(
        (a, b) =>
          new Date(a.lastSeenAt).getTime() - new Date(b.lastSeenAt).getTime()
      );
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

    const user = await User.findById(grant.userId).lean();
    hasPassword = Boolean(user?.passwordHash);
    userEmail = user?.email || "";
  }

  const { isHttps } = resolveSiteOrigin(req);
  const cookieVal = createReaderSessionToken(grantId, sessionId);
  const res = NextResponse.json({
    ok: true,
    redirectTo: "/read",
    hasPassword,
    email: userEmail,
  });
  res.cookies.set(READER_COOKIE_NAME, cookieVal, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
