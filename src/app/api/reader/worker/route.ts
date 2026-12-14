import fs from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const CANDIDATE_WORKER_PATHS = [
  path.join(process.cwd(), "public", "pdf.worker.min.mjs"),
  path.join(
    process.cwd(),
    "node_modules",
    "pdfjs-dist",
    "build",
    "pdf.worker.min.mjs"
  ),
];

let cachedWorkerSource: string | null = null;

/**
 * Streams PDF.js ES module worker from memory with strict `application/javascript`
 * MIME type so reverse proxies/CDNs serving `.mjs` as `text/plain` never break `import()`.
 */
export async function GET() {
  if (!cachedWorkerSource) {
    for (const filePath of CANDIDATE_WORKER_PATHS) {
      try {
        cachedWorkerSource = await fs.readFile(filePath, "utf8");
        break;
      } catch {
        // Try next fallback location
      }
    }
  }

  if (cachedWorkerSource) {
    return new NextResponse(cachedWorkerSource, {
      status: 200,
      headers: {
        "Content-Type": "application/javascript; charset=utf-8",
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  return NextResponse.json(
    { error: "PDF worker bundle unavailable" },
    { status: 404 }
  );
}
