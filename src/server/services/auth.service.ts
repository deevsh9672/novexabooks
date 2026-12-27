import { cookies } from "next/headers";
import { serverEnv } from "../lib/env";
import {
  sha256,
  signPayload,
  timingSafeEqualHex,
  verifySignedPayload,
} from "../lib/crypto";
import { verifyPassword } from "../lib/password";
import { tryConnectDB } from "../lib/db";
import { readDemoDb, writeDemoDb } from "../lib/demo-store";
import { AccessGrant, Order, Product, User } from "../models";

export const ADMIN_COOKIE_NAME = "sovereign_admin_session";
export const READER_COOKIE_NAME = "sovereign_reader_session";

interface AdminSessionPayload {
  email: string;
  role: "admin";
  [key: string]: unknown;
}

interface ReaderSessionPayload {
  grantId: string;
  sessionId: string;
  [key: string]: unknown;
}

export function verifyAdminCredentials(email: string, password: string): boolean {
  if (!email || !password) return false;
  const normalizedEmail = email.trim().toLowerCase();
  if (normalizedEmail !== serverEnv.adminEmail) return false;

  if (serverEnv.adminPasswordHash) {
    return verifyPassword(password, serverEnv.adminPasswordHash);
  }
  if (serverEnv.adminPasswordSha256) {
    return timingSafeEqualHex(
      sha256(password),
      serverEnv.adminPasswordSha256.toLowerCase()
    );
  }
  if (!serverEnv.adminPasscode) {
    return false;
  }
  return timingSafeEqualHex(sha256(password), sha256(serverEnv.adminPasscode));
}

export function createAdminSessionToken(email: string): string {
  return signPayload<AdminSessionPayload>(
    { email: email.toLowerCase(), role: "admin" },
    serverEnv.appSecret,
    60 * 60 * 12
  );
}

export async function getAdminSession(): Promise<AdminSessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
  if (!token) return null;
  const verified = verifySignedPayload<AdminSessionPayload>(
    token,
    serverEnv.appSecret
  );
  if (!verified || verified.role !== "admin") return null;
  return verified;
}

export async function requireAdmin(): Promise<AdminSessionPayload> {
  const session = await getAdminSession();
  if (!session) {
    throw new Error("UNAUTHORIZED_ADMIN");
  }
  return session;
}

export function createReaderSessionToken(
  grantId: string,
  sessionId: string
): string {
  return signPayload<ReaderSessionPayload>(
    { grantId, sessionId },
    serverEnv.readerSigningSecret,
    60 * 60 * 24 * 30
  );
}

export async function getVerifiedReaderContext() {
  const cookieStore = await cookies();
  const raw = cookieStore.get(READER_COOKIE_NAME)?.value;
  if (!raw) return null;

  const payload = verifySignedPayload<ReaderSessionPayload>(
    raw,
    serverEnv.readerSigningSecret
  );
  if (!payload?.grantId || !payload?.sessionId) return null;

  const conn = await tryConnectDB();
  if (!conn) {
    const db = readDemoDb();
    const grant = db.accessGrants.find((g) => g._id === payload.grantId);
    if (!grant || grant.revoked) return null;
    const activeSession = grant.activeSessions.find(
      (s) => s.sessionId === payload.sessionId
    );
    if (!activeSession) return null;
    const order = db.orders.find((o) => o._id === grant.orderId);
    if (!order || order.status !== "paid") return null;
    const user = db.users.find((u) => u._id === grant.userId);
    const product = db.products.find((p) => p._id === grant.productId);
    if (!user || !product) return null;

    activeSession.lastSeenAt = new Date().toISOString();
    writeDemoDb(db);

    return {
      isDemo: true as const,
      grant,
      order,
      user,
      product,
      sessionId: payload.sessionId,
    };
  }

  const grant = await AccessGrant.findById(payload.grantId);
  if (!grant || grant.revoked) return null;

  const activeSession = grant.activeSessions.find(
    (s) => s.sessionId === payload.sessionId
  );
  if (!activeSession) return null;

  const order = await Order.findById(grant.orderId);
  if (!order || order.status !== "paid") return null;

  const [user, product] = await Promise.all([
    User.findById(grant.userId),
    Product.findById(grant.productId),
  ]);
  if (!user || !product) return null;

  // Atomic timestamp update avoids Mongoose VersionError under concurrent navigation/logout
  await AccessGrant.updateOne(
    { _id: grant._id, "activeSessions.sessionId": payload.sessionId },
    { $set: { "activeSessions.$.lastSeenAt": new Date() } }
  ).catch(() => {});

  return {
    isDemo: false as const,
    grant,
    order,
    user,
    product,
    sessionId: payload.sessionId,
  };
}
