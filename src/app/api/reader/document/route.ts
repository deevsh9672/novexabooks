import { NextResponse } from "next/server";
import { verifySignedPayload } from "@/server/lib/crypto";
import { serverEnv } from "@/server/lib/env";
import { tryConnectDB } from "@/server/lib/db";
import { readDemoDb } from "@/server/lib/demo-store";
import { AccessGrant, Product } from "@/server/models";
import { getPrivateObject } from "@/server/services/storage.service";
import {
  generateFreePreviewPdf,
  generateSampleEbookPdf,
} from "@/server/services/pdf-sample.service";

interface StreamTokenPayload {
  preview?: boolean;
  freePreviewPages?: number;
  grantId?: string;
  sessionId?: string;
  productId: string;
  [key: string]: unknown;
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const token = searchParams.get("token") || "";

  const verified = verifySignedPayload<StreamTokenPayload>(
    token,
    serverEnv.readerSigningSecret
  );
  if (!verified) {
    return NextResponse.json(
      { error: "Expired or invalid stream token" },
      { status: 403 }
    );
  }

  // Strictly enforce 3-page truncated PDF for unauthenticated free preview
  if (verified.preview) {
    const previewLimit = Math.min(Math.max(verified.freePreviewPages || 3, 1), 4);
    const previewPdf = generateFreePreviewPdf(previewLimit).buffer;
    return new NextResponse(new Uint8Array(previewPdf), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": "inline",
        "Cache-Control": "private, no-store, no-cache, must-revalidate",
        Pragma: "no-cache",
        "X-Content-Type-Options": "nosniff",
        "X-Robots-Tag": "noindex, nofollow",
      },
    });
  }

  if (!verified.grantId || !verified.sessionId) {
    return NextResponse.json({ error: "Invalid grant token" }, { status: 403 });
  }

  let fileKey = "";
  const conn = await tryConnectDB();
  if (!conn) {
    const db = readDemoDb();
    const grant = db.accessGrants.find((g) => g._id === verified.grantId);
    if (
      !grant ||
      grant.revoked ||
      !grant.activeSessions.some((s) => s.sessionId === verified.sessionId)
    ) {
      return NextResponse.json({ error: "Access revoked" }, { status: 403 });
    }
    const product = db.products.find((p) => p._id === verified.productId);
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    fileKey = product.fileKey;
  } else {
    const grant = await AccessGrant.findById(verified.grantId).lean();
    if (!grant || grant.revoked) {
      return NextResponse.json({ error: "Access revoked" }, { status: 403 });
    }

    const hasSession = grant.activeSessions.some(
      (s) => s.sessionId === verified.sessionId
    );
    if (!hasSession) {
      return NextResponse.json({ error: "Session invalidated" }, { status: 403 });
    }

    const product = await Product.findById(verified.productId).lean();
    if (!product) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    fileKey = product.fileKey;
  }

  let pdfBuffer: Buffer;
  try {
    if (!fileKey) {
      pdfBuffer = generateSampleEbookPdf().buffer;
    } else {
      pdfBuffer = await getPrivateObject(fileKey);
    }
  } catch {
    pdfBuffer = generateSampleEbookPdf().buffer;
  }

  return new NextResponse(new Uint8Array(pdfBuffer), {
    status: 200,
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": "inline",
      "Cache-Control": "private, no-store, no-cache, must-revalidate",
      Pragma: "no-cache",
      "X-Content-Type-Options": "nosniff",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}
