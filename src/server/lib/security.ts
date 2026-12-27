import crypto from "crypto";
import path from "path";

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function isValidObjectId(id: string): boolean {
  return /^[a-f0-9]{24}$/i.test(id.trim());
}

/**
 * Returns a client-safe error message without exposing raw stack traces,
 * database URIs, or internal third-party secrets in production.
 */
export function safeApiError(err: unknown, fallback: string): string {
  if (process.env.NODE_ENV !== "production") {
    return err instanceof Error ? err.message : fallback;
  }
  if (!(err instanceof Error)) return fallback;
  const msg = err.message || "";
  if (
    /mongodb|mongoose|econnrefused|etimedout|enotfound|syntaxerror|typeerror|referenceerror|cast to objectid|duplicate key|secret|password|token/i.test(
      msg
    )
  ) {
    return fallback;
  }
  return msg.length > 0 && msg.length <= 180 ? msg : fallback;
}

export type UploadKind = "cover" | "pdf" | "video";

export interface ValidatedUpload {
  safeFilename: string;
  contentType: string;
}

function hasPdfMagic(buf: Buffer): boolean {
  return (
    buf.length >= 5 &&
    buf[0] === 0x25 &&
    buf[1] === 0x50 &&
    buf[2] === 0x44 &&
    buf[3] === 0x46 &&
    buf[4] === 0x2d
  );
}

function detectImageMagic(
  buf: Buffer
): { ext: string; mime: string } | null {
  if (buf.length < 12) return null;
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { ext: ".jpg", mime: "image/jpeg" };
  }
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47
  ) {
    return { ext: ".png", mime: "image/png" };
  }
  // WEBP: RIFF....WEBP
  if (
    buf.subarray(0, 4).toString("ascii") === "RIFF" &&
    buf.subarray(8, 12).toString("ascii") === "WEBP"
  ) {
    return { ext: ".webp", mime: "image/webp" };
  }
  return null;
}

function detectVideoMagic(
  buf: Buffer
): { ext: string; mime: string } | null {
  if (buf.length < 12) return null;
  // MP4 / ISO Base Media: ....ftyp
  if (buf.subarray(4, 8).toString("ascii") === "ftyp") {
    return { ext: ".mp4", mime: "video/mp4" };
  }
  // WebM / EBML: 1A 45 DF A3
  if (
    buf[0] === 0x1a &&
    buf[1] === 0x45 &&
    buf[2] === 0xdf &&
    buf[3] === 0xa3
  ) {
    return { ext: ".webm", mime: "video/webm" };
  }
  return null;
}

/**
 * Validates file uploads by extension + magic bytes and generates a UUID-based
 * non-executable filename (SVG/HTML/JS/executable uploads are rejected).
 */
export function validateUploadedFile(
  kind: UploadKind,
  originalName: string,
  declaredMime: string,
  buffer: Buffer
): ValidatedUpload {
  const rawExt = path.extname(originalName || "").toLowerCase();
  const id = crypto.randomUUID();

  if (kind === "cover") {
    const allowedExt = new Set([".jpg", ".jpeg", ".png", ".webp"]);
    if (!allowedExt.has(rawExt)) {
      throw new Error("Only JPG, PNG, or WEBP cover images are allowed.");
    }
    const detected = detectImageMagic(buffer);
    if (!detected) {
      throw new Error("Invalid image file signature.");
    }
    if (declaredMime && !declaredMime.startsWith("image/")) {
      throw new Error("Invalid image MIME type.");
    }
    return {
      safeFilename: `cover-${id}${detected.ext}`,
      contentType: detected.mime,
    };
  }

  if (kind === "video") {
    const allowedExt = new Set([".mp4", ".webm"]);
    if (!allowedExt.has(rawExt)) {
      throw new Error("Only MP4 or WebM videos are allowed.");
    }
    const detected = detectVideoMagic(buffer);
    if (!detected) {
      throw new Error("Invalid video file signature.");
    }
    if (declaredMime && !declaredMime.startsWith("video/")) {
      throw new Error("Invalid video MIME type.");
    }
    return {
      safeFilename: `video-${id}${detected.ext}`,
      contentType: detected.mime,
    };
  }

  // kind === "pdf"
  if (rawExt !== ".pdf" || !hasPdfMagic(buffer)) {
    throw new Error("Only valid PDF documents (%PDF-) are allowed.");
  }
  return {
    safeFilename: `book-${id}.pdf`,
    contentType: "application/pdf",
  };
}

export { isAllowedRequestOrigin } from "./origin";
