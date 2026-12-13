import { v2 as cloudinary } from "cloudinary";
import path from "path";
import crypto from "crypto";
import { serverEnv } from "../lib/env";
import { signBunnyStreamUrl } from "../lib/crypto";

export function isCloudinaryConfigured(): boolean {
  const cloudName = serverEnv.cloudinaryCloudName;
  const apiKey = serverEnv.cloudinaryApiKey;
  const apiSecret = serverEnv.cloudinaryApiSecret;
  return Boolean(
    cloudName &&
      apiKey &&
      apiSecret &&
      !cloudName.includes("your-") &&
      !apiKey.includes("your-") &&
      !apiSecret.includes("your-")
  );
}

function configureCloudinary() {
  cloudinary.config({
    cloud_name: serverEnv.cloudinaryCloudName,
    api_key: serverEnv.cloudinaryApiKey,
    api_secret: serverEnv.cloudinaryApiSecret,
    secure: true,
  });
  return cloudinary;
}

export async function uploadImageToCloudinary(
  filename: string,
  buffer: Buffer
): Promise<{ url: string; publicId: string }> {
  const cld = configureCloudinary();
  const baseName = path
    .basename(filename, path.extname(filename))
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "-");
  const publicId = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}-${baseName}`;

  const result = await new Promise<{ secure_url: string; public_id: string }>(
    (resolve, reject) => {
      const stream = cld.uploader.upload_stream(
        {
          resource_type: "image",
          folder: `${serverEnv.cloudinaryFolder}/covers`,
          public_id: publicId,
          overwrite: false,
          transformation: [{ quality: "auto", fetch_format: "auto" }],
        },
        (err, res) => {
          if (err || !res) return reject(err || new Error("Cloudinary image upload failed"));
          resolve({ secure_url: res.secure_url, public_id: res.public_id });
        }
      );
      stream.end(buffer);
    }
  );

  return { url: result.secure_url, publicId: result.public_id };
}

export async function uploadVideoToCloudinary(
  filename: string,
  buffer: Buffer,
  options?: { authenticated?: boolean }
): Promise<{ url: string; publicId: string; reference: string }> {
  const cld = configureCloudinary();
  const baseName = path
    .basename(filename, path.extname(filename))
    .toLowerCase()
    .replace(/[^a-z0-9-_]/g, "-");
  const publicId = `${Date.now()}-${crypto.randomBytes(4).toString("hex")}-${baseName}`;
  const authenticated = Boolean(options?.authenticated);

  const result = await new Promise<{ secure_url: string; public_id: string }>(
    (resolve, reject) => {
      const stream = cld.uploader.upload_stream(
        {
          resource_type: "video",
          folder: `${serverEnv.cloudinaryFolder}/videos`,
          public_id: publicId,
          type: authenticated ? "authenticated" : "upload",
          overwrite: false,
        },
        (err, res) => {
          if (err || !res) return reject(err || new Error("Cloudinary video upload failed"));
          resolve({ secure_url: res.secure_url, public_id: res.public_id });
        }
      );
      stream.end(buffer);
    }
  );

  return {
    url: result.secure_url,
    publicId: result.public_id,
    reference: authenticated
      ? `cld-auth:${result.public_id}`
      : `cld:${result.public_id}`,
  };
}

export function signCloudinaryVideoUrl(
  publicId: string,
  authenticated = false
): { url: string; signed: boolean } {
  const cld = configureCloudinary();
  if (!serverEnv.cloudinaryCloudName || serverEnv.cloudinaryCloudName.includes("your-")) {
    return { url: "", signed: false };
  }

  const url = cld.url(publicId, {
    resource_type: "video",
    type: authenticated ? "authenticated" : "upload",
    sign_url: authenticated,
    secure: true,
    format: "mp4",
    transformation: [{ quality: "auto" }],
  });

  return { url, signed: authenticated };
}

export interface ResolvedVideoPlayback {
  kind: "video" | "iframe" | "demo";
  url: string;
  signed: boolean;
  provider: "cloudinary" | "bunny" | "local" | "demo";
}

/**
 * Resolves any stored video reference (`demo:...`, `cld:...`, `cld-auth:...`,
 * `https://...mp4`, `/uploads/videos/...`, or a Bunny Stream video ID) into a playback descriptor.
 */
export function resolveVideoPlayback(
  videoRef?: string | null,
  ttlSeconds = 1800
): ResolvedVideoPlayback | null {
  const raw = (videoRef || "").trim();
  if (!raw) return null;

  if (raw.startsWith("demo:")) {
    return { kind: "demo", url: raw, signed: false, provider: "demo" };
  }

  if (raw.startsWith("cld-auth:")) {
    const publicId = raw.slice("cld-auth:".length);
    const { url, signed } = signCloudinaryVideoUrl(publicId, true);
    return url ? { kind: "video", url, signed, provider: "cloudinary" } : null;
  }

  if (raw.startsWith("cld:")) {
    const publicId = raw.slice("cld:".length);
    const { url } = signCloudinaryVideoUrl(publicId, false);
    return url
      ? { kind: "video", url, signed: false, provider: "cloudinary" }
      : null;
  }

  if (
    raw.startsWith("https://res.cloudinary.com/") ||
    raw.startsWith("http://res.cloudinary.com/")
  ) {
    return { kind: "video", url: raw, signed: false, provider: "cloudinary" };
  }

  if (
    raw.startsWith("/uploads/videos/") ||
    raw.startsWith("/api/media/videos/")
  ) {
    return { kind: "video", url: raw, signed: false, provider: "local" };
  }

  if (raw.startsWith("https://") && /\.(mp4|webm|m3u8)(\?|$)/i.test(raw)) {
    return { kind: "video", url: raw, signed: false, provider: "cloudinary" };
  }

  const bunny = signBunnyStreamUrl(raw, ttlSeconds);
  if (bunny.embedUrl) {
    return {
      kind: "iframe",
      url: bunny.embedUrl,
      signed: bunny.signed,
      provider: "bunny",
    };
  }

  return null;
}
