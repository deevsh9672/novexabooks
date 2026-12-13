import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/services/auth.service";
import {
  putMediaVideo,
  putPrivateObject,
  putPublicCover,
} from "@/server/services/storage.service";

export async function POST(req: Request) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const formData = await req.formData();
  const file = formData.get("file");
  const kind = (formData.get("kind") as string) || "pdf";
  const authenticated = formData.get("authenticated") === "true";

  if (!(file instanceof File)) {
    return NextResponse.json({ error: "No file provided" }, { status: 400 });
  }

  const buffer = Buffer.from(await file.arrayBuffer());
  const maxBytes = kind === "video" ? 200 * 1024 * 1024 : 50 * 1024 * 1024;
  if (buffer.length > maxBytes) {
    return NextResponse.json(
      { error: `File exceeds ${kind === "video" ? "200MB" : "50MB"} limit` },
      { status: 400 }
    );
  }

  if (kind === "cover") {
    const coverUrl = await putPublicCover(
      file.name,
      buffer,
      file.type || "image/webp"
    );
    return NextResponse.json({ coverUrl });
  }

  if (kind === "video") {
    const uploaded = await putMediaVideo(file.name, buffer, { authenticated });
    return NextResponse.json(uploaded);
  }

  // Private book PDF -> NEVER public URL
  const safeBase = file.name
    .toLowerCase()
    .replace(/[^a-z0-9.-]/g, "-")
    .replace(/-+/g, "-");
  const key = `books/${Date.now()}-${safeBase}`;
  const fileKey = await putPrivateObject(
    key,
    buffer,
    file.type || "application/pdf"
  );

  return NextResponse.json({ fileKey });
}
