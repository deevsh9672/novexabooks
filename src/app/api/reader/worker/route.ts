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

/**
 * Streams PDF.js ES module worker with strict `application/javascript` MIME type
 * so reverse proxies/CDNs serving `.mjs` as `text/plain` never break browser `import()`.
 */
export async function GET() {
  for (const filePath of CANDIDATE_WORKER_PATHS) {
    try {
      const contents = await fs.readFile(filePath);
      return new NextResponse(new Uint8Array(contents), {
        status: 200,
        headers: {
          "Content-Type": "application/javascript; charset=utf-8",
          "Cache-Control": "public, max-age=86400",
          "X-Content-Type-Options": "nosniff",
        },
      });
    } catch {
      // Try next fallback location
    }
  }

  return NextResponse.json(
    { error: "PDF worker bundle unavailable" },
    { status: 404 }
  );
}
