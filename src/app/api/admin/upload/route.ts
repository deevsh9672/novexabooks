import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/services/auth.service";
import { checkRateLimit, getClientIp } from "@/server/lib/rate-limit";
import {
  safeApiError,
  validateUploadedFile,
  type UploadKind,
} from "@/server/lib/security";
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

  const rl = checkRateLimit(`admin-upload:${getClientIp(req)}`, 30, 10 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many uploads. Please wait." }, { status: 429 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    const rawKind = (formData.get("kind") as string) || "pdf";
    const authenticated = formData.get("authenticated") === "true";

    if (rawKind !== "cover" && rawKind !== "pdf" && rawKind !== "video") {
      return NextResponse.json({ error: "Invalid upload kind" }, { status: 400 });
    }
    const kind: UploadKind = rawKind;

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

    const validated = validateUploadedFile(kind, file.name, file.type, buffer);

    if (kind === "cover") {
      const coverUrl = await putPublicCover(
        validated.safeFilename,
        buffer,
        validated.contentType
      );
      return NextResponse.json({ coverUrl });
    }

    if (kind === "video") {
      const uploaded = await putMediaVideo(validated.safeFilename, buffer, {
        authenticated,
      });
      return NextResponse.json(uploaded);
    }

    // Private book PDF -> NEVER public URL
    const key = `books/${Date.now()}-${validated.safeFilename}`;
    const fileKey = await putPrivateObject(key, buffer, validated.contentType);
    return NextResponse.json({ fileKey });
  } catch (err) {
    return NextResponse.json(
      { error: safeApiError(err, "Upload rejected") },
      { status: 400 }
    );
  }
}
