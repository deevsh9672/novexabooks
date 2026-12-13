import { NextResponse } from "next/server";
import { verifySignedPayload } from "@/server/lib/crypto";
import { serverEnv } from "@/server/lib/env";
import { connectDB } from "@/server/lib/db";
import { AccessGrant, Product } from "@/server/models";
import { getPrivateObject } from "@/server/services/storage.service";

interface StreamTokenPayload {
  grantId: string;
  sessionId: string;
  productId: string;
  [key: string]: unknown;
}

export async function GET(
  req: Request,
  context: { params: Promise<{ page: string }> }
) {
  const { page } = await context.params;
  const pageNum = Number(page);
  if (!Number.isInteger(pageNum) || pageNum < 1 || pageNum > 2000) {
    return NextResponse.json({ error: "Invalid page" }, { status: 400 });
  }

  const { searchParams } = new URL(req.url);
  const token = searchParams.get("token") || "";
  const verified = verifySignedPayload<StreamTokenPayload>(
    token,
    serverEnv.readerSigningSecret
  );
  if (!verified) {
    return NextResponse.json({ error: "Expired or invalid stream token" }, { status: 403 });
  }

  await connectDB();
  const grant = await AccessGrant.findById(verified.grantId).lean();
  if (
    !grant ||
    grant.revoked ||
    !grant.activeSessions.some((s) => s.sessionId === verified.sessionId)
  ) {
    return NextResponse.json({ error: "Session unauthorized" }, { status: 403 });
  }

  const product = await Product.findById(verified.productId).lean();
  if (!product || !product.pagesPrefix) {
    return NextResponse.json({ error: "Pre-rendered page not configured" }, { status: 404 });
  }

  const prefix = product.pagesPrefix.replace(/\/+$/, "");
  const pageBytes = await getPrivateObject(`${prefix}/page-${pageNum}.webp`);

  return new NextResponse(new Uint8Array(pageBytes), {
    status: 200,
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "private, no-store, no-cache, must-revalidate",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
