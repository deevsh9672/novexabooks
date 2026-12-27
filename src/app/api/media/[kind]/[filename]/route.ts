import fs from "fs/promises";
import path from "path";
import { NextResponse } from "next/server";

const MIME_MAP: Record<string, string> = {
  ".webp": "image/webp",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
};

export async function GET(
  req: Request,
  context: { params: Promise<{ kind: string; filename: string }> }
) {
  const { kind, filename } = await context.params;
  if (kind !== "covers" && kind !== "videos") {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const safeName = path.basename(filename);
  if (!safeName || safeName.includes("..")) {
    return NextResponse.json({ error: "Invalid filename" }, { status: 400 });
  }

  const filePath = path.resolve(
    process.cwd(),
    "public",
    "uploads",
    kind,
    safeName
  );

  try {
    const stat = await fs.stat(filePath);
    const ext = path.extname(safeName).toLowerCase();
    const contentType = MIME_MAP[ext];
    if (!contentType) {
      return NextResponse.json({ error: "Unsupported media type" }, { status: 403 });
    }
    const range = req.headers.get("range");

    if (range && kind === "videos") {
      const match = /bytes=(\d+)-(\d*)/.exec(range);
      if (match) {
        const start = Number(match[1]);
        const end = match[2] ? Math.min(Number(match[2]), stat.size - 1) : stat.size - 1;
        const chunkSize = end - start + 1;
        const fh = await fs.open(filePath, "r");
        try {
          const buf = Buffer.alloc(chunkSize);
          await fh.read(buf, 0, chunkSize, start);
          return new NextResponse(new Uint8Array(buf), {
            status: 206,
            headers: {
              "Content-Range": `bytes ${start}-${end}/${stat.size}`,
              "Accept-Ranges": "bytes",
              "Content-Length": String(chunkSize),
              "Content-Type": contentType,
              "X-Content-Type-Options": "nosniff",
              "Content-Security-Policy": "default-src 'none'; sandbox",
              "Cache-Control": "public, max-age=3600",
            },
          });
        } finally {
          await fh.close();
        }
      }
    }

    const bytes = await fs.readFile(filePath);
    return new NextResponse(new Uint8Array(bytes), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Length": String(stat.size),
        "Accept-Ranges": "bytes",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; sandbox",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch {
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }
}
