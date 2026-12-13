import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
} from "@aws-sdk/client-s3";
import { serverEnv } from "../lib/env";
import {
  isCloudinaryConfigured,
  uploadImageToCloudinary,
  uploadVideoToCloudinary,
} from "./cloudinary.service";

const LOCAL_PRIVATE_ROOT = path.resolve(process.cwd(), "storage", "private");
const LOCAL_PUBLIC_COVERS_ROOT = path.resolve(
  process.cwd(),
  "public",
  "uploads",
  "covers"
);
const LOCAL_PUBLIC_VIDEOS_ROOT = path.resolve(
  process.cwd(),
  "public",
  "uploads",
  "videos"
);

function sanitizeKey(key: string): string {
  const normalized = key.replace(/\\/g, "/").replace(/^\/+/, "");
  if (!normalized || normalized.includes("..")) {
    throw new Error("Invalid storage key");
  }
  return normalized;
}

let s3Client: S3Client | null = null;
function getR2Client(): S3Client {
  if (!s3Client) {
    const endpoint = process.env.R2_ENDPOINT;
    const accessKeyId = process.env.R2_ACCESS_KEY_ID;
    const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
    if (!endpoint || !accessKeyId || !secretAccessKey) {
      throw new Error("Cloudflare R2 credentials are not configured");
    }
    s3Client = new S3Client({
      region: "auto",
      endpoint,
      credentials: { accessKeyId, secretAccessKey },
    });
  }
  return s3Client;
}

export async function putPrivateObject(
  key: string,
  body: Buffer,
  contentType: string
): Promise<string> {
  const safeKey = sanitizeKey(key);

  if (serverEnv.storageDriver === "r2") {
    const bucket = process.env.R2_PRIVATE_BUCKET;
    if (!bucket) throw new Error("R2_PRIVATE_BUCKET is not configured");
    await getR2Client().send(
      new PutObjectCommand({
        Bucket: bucket,
        Key: safeKey,
        Body: body,
        ContentType: contentType,
        ACL: "private",
      })
    );
    return safeKey;
  }

  const dest = path.resolve(LOCAL_PRIVATE_ROOT, safeKey);
  if (!dest.startsWith(LOCAL_PRIVATE_ROOT)) {
    throw new Error("Path traversal blocked");
  }
  await fs.mkdir(path.dirname(dest), { recursive: true });
  await fs.writeFile(dest, body);
  return safeKey;
}

export async function getPrivateObject(key: string): Promise<Buffer> {
  const safeKey = sanitizeKey(key);

  if (serverEnv.storageDriver === "r2") {
    const bucket = process.env.R2_PRIVATE_BUCKET;
    if (!bucket) throw new Error("R2_PRIVATE_BUCKET is not configured");
    const response = await getR2Client().send(
      new GetObjectCommand({ Bucket: bucket, Key: safeKey })
    );
    if (!response.Body) {
      throw new Error("Empty object body from R2");
    }
    const bytes = await response.Body.transformToByteArray();
    return Buffer.from(bytes);
  }

  const src = path.resolve(LOCAL_PRIVATE_ROOT, safeKey);
  if (!src.startsWith(LOCAL_PRIVATE_ROOT)) {
    throw new Error("Path traversal blocked");
  }
  return fs.readFile(src);
}

export async function putPublicCover(
  filename: string,
  body: Buffer,
  contentType: string
): Promise<string> {
  if (
    serverEnv.mediaStorageDriver === "cloudinary" &&
    isCloudinaryConfigured()
  ) {
    const { url } = await uploadImageToCloudinary(filename, body);
    return url;
  }

  const ext = path.extname(filename).toLowerCase() || ".webp";
  const safeName = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;

  if (serverEnv.storageDriver === "r2" && process.env.R2_PUBLIC_COVERS_BUCKET) {
    const key = `covers/${safeName}`;
    await getR2Client().send(
      new PutObjectCommand({
        Bucket: process.env.R2_PUBLIC_COVERS_BUCKET,
        Key: key,
        Body: body,
        ContentType: contentType,
      })
    );
    const base = (process.env.R2_PUBLIC_COVERS_URL || "").replace(/\/+$/, "");
    return base ? `${base}/${key}` : `/${key}`;
  }

  await fs.mkdir(LOCAL_PUBLIC_COVERS_ROOT, { recursive: true });
  await fs.writeFile(path.join(LOCAL_PUBLIC_COVERS_ROOT, safeName), body);
  return `/api/media/covers/${safeName}`;
}

export async function putMediaVideo(
  filename: string,
  body: Buffer,
  options?: { authenticated?: boolean }
): Promise<{ videoRef: string; url: string; provider: "cloudinary" | "local" }> {
  if (
    serverEnv.mediaStorageDriver === "cloudinary" &&
    isCloudinaryConfigured()
  ) {
    const uploaded = await uploadVideoToCloudinary(filename, body, options);
    return {
      videoRef: uploaded.reference,
      url: uploaded.url,
      provider: "cloudinary",
    };
  }

  const ext = path.extname(filename).toLowerCase() || ".mp4";
  const safeName = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
  await fs.mkdir(LOCAL_PUBLIC_VIDEOS_ROOT, { recursive: true });
  await fs.writeFile(path.join(LOCAL_PUBLIC_VIDEOS_ROOT, safeName), body);
  const localPath = `/api/media/videos/${safeName}`;
  return { videoRef: localPath, url: localPath, provider: "local" };
}
