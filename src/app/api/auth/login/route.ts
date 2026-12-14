import { NextResponse } from "next/server";
import { tryConnectDB } from "@/server/lib/db";
import { readDemoDb, writeDemoDb } from "@/server/lib/demo-store";
import { checkRateLimit, getClientIp } from "@/server/lib/rate-limit";
import { customerLoginSchema } from "@/server/lib/validation";
import { verifyPassword } from "@/server/lib/password";
import { generateOpaqueToken, sha256 } from "@/server/lib/crypto";
import { resolveSiteOrigin } from "@/server/lib/env";
import { AccessGrant, Order, User } from "@/server/models";
import {
  createReaderSessionToken,
  READER_COOKIE_NAME,
} from "@/server/services/auth.service";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`cust-login:${ip}`, 12, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait 15 minutes." },
      { status: 429 }
    );
  }

  const body = await req.json();
  const parsed = customerLoginSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid email or password" },
      { status: 400 }
    );
  }

  const { email, password } = parsed.data;
  const replaceOldest = Boolean((body as { replaceOldest?: boolean }).replaceOldest);
  const sessionId = generateOpaqueToken(16);
  const ipHash = sha256(ip).slice(0, 16);
  const userAgent = (req.headers.get("user-agent") || "Browser").slice(0, 140);

  const conn = await tryConnectDB();
  let grantId = "";

  if (!conn) {
    const db = readDemoDb();
    const user = db.users.find((u) => u.email === email);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { error: "Invalid email or password. Use Magic Link if you haven't set a password yet." },
        { status: 401 }
      );
    }

    const paidOrder = db.orders.find(
      (o) => o.user === user._id && o.status === "paid"
    );
    if (!paidOrder) {
      return NextResponse.json(
        { error: "No active paid subscription found for this account." },
        { status: 403 }
      );
    }

    const grant = db.accessGrants.find(
      (g) => g.orderId === paidOrder._id && !g.revoked
    );
    if (!grant) {
      return NextResponse.json(
        { error: "Reader access is revoked or unavailable." },
        { status: 403 }
      );
    }

    if (grant.activeSessions.length >= grant.maxDevices) {
      if (!replaceOldest) {
        return NextResponse.json(
          { error: "DEVICE_LIMIT_REACHED", maxDevices: grant.maxDevices },
          { status: 409 }
        );
      }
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
    const user = await User.findOne({ email });
    if (!user || !verifyPassword(password, user.passwordHash)) {
      return NextResponse.json(
        { error: "Invalid email or password. Use Magic Link if you haven't set a password yet." },
        { status: 401 }
      );
    }

    const paidOrder = await Order.findOne({
      user: user._id,
      status: "paid",
    }).sort({ createdAt: -1 });
    if (!paidOrder) {
      return NextResponse.json(
        { error: "No active paid subscription found for this account." },
        { status: 403 }
      );
    }

    const grant = await AccessGrant.findOne({
      orderId: paidOrder._id,
      revoked: false,
    });
    if (!grant) {
      return NextResponse.json(
        { error: "Reader access is revoked or unavailable." },
        { status: 403 }
      );
    }

    if (grant.activeSessions.length >= grant.maxDevices) {
      if (!replaceOldest) {
        return NextResponse.json(
          { error: "DEVICE_LIMIT_REACHED", maxDevices: grant.maxDevices },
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
  }

  const { isHttps } = resolveSiteOrigin(req);
  const cookieVal = createReaderSessionToken(grantId, sessionId);
  const res = NextResponse.json({ ok: true, redirectTo: "/read" });
  res.cookies.set(READER_COOKIE_NAME, cookieVal, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return res;
}
