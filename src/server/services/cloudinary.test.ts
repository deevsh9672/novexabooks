import { afterEach, beforeEach, describe, expect, it } from "vitest";
import fs from "fs/promises";
import path from "path";
import {
  isCloudinaryConfigured,
  resolveVideoPlayback,
  signCloudinaryVideoUrl,
} from "./cloudinary.service";
import { putMediaVideo, putPublicCover } from "./storage.service";

describe("Cloudinary image & video storage service", () => {
  const origEnv = { ...process.env };

  beforeEach(() => {
    process.env = { ...origEnv };
  });

  afterEach(() => {
    process.env = origEnv;
  });

  it("detects placeholder vs configured Cloudinary credentials", () => {
    process.env.CLOUDINARY_CLOUD_NAME = "your-cloud-name";
    process.env.CLOUDINARY_API_KEY = "your-api-key";
    process.env.CLOUDINARY_API_SECRET = "your-api-secret";
    expect(isCloudinaryConfigured()).toBe(false);

    process.env.CLOUDINARY_CLOUD_NAME = "novexa-demo";
    process.env.CLOUDINARY_API_KEY = "1234567890";
    process.env.CLOUDINARY_API_SECRET = "dummy-cloudinary-secret-xyz";
    expect(isCloudinaryConfigured()).toBe(true);
  });

  it("generates signed authenticated Cloudinary video URLs", () => {
    process.env.CLOUDINARY_CLOUD_NAME = "novexa-demo";
    process.env.CLOUDINARY_API_KEY = "1234567890";
    process.env.CLOUDINARY_API_SECRET = "dummy-cloudinary-secret-xyz";

    const signed = signCloudinaryVideoUrl("sovereign-ebook/videos/bonus1", true);
    expect(signed.signed).toBe(true);
    expect(signed.url).toContain("https://res.cloudinary.com/novexa-demo/video/authenticated/");
    expect(signed.url).toContain("/s--");
    expect(signed.url).toContain("sovereign-ebook/videos/bonus1");

    const pub = signCloudinaryVideoUrl("sovereign-ebook/videos/teaser", false);
    expect(pub.signed).toBe(false);
    expect(pub.url).toContain("https://res.cloudinary.com/novexa-demo/video/upload/");
  });

  it("resolves Cloudinary refs, direct MP4 URLs, local paths, and Bunny IDs", () => {
    process.env.CLOUDINARY_CLOUD_NAME = "novexa-demo";
    process.env.CLOUDINARY_API_KEY = "123456";
    process.env.CLOUDINARY_API_SECRET = "dummy-secret-abc";

    const cldAuth = resolveVideoPlayback("cld-auth:sovereign-ebook/videos/v1");
    expect(cldAuth?.kind).toBe("video");
    expect(cldAuth?.provider).toBe("cloudinary");
    expect(cldAuth?.signed).toBe(true);

    const cldPublic = resolveVideoPlayback("cld:sovereign-ebook/videos/teaser");
    expect(cldPublic?.kind).toBe("video");
    expect(cldPublic?.provider).toBe("cloudinary");
    expect(cldPublic?.signed).toBe(false);

    const directCld = resolveVideoPlayback(
      "https://res.cloudinary.com/demo/video/upload/sample.mp4"
    );
    expect(directCld?.kind).toBe("video");
    expect(directCld?.provider).toBe("cloudinary");

    const local = resolveVideoPlayback("/uploads/videos/demo.mp4");
    expect(local?.kind).toBe("video");
    expect(local?.provider).toBe("local");

    process.env.BUNNY_STREAM_LIBRARY_ID = "99999";
    process.env.BUNNY_STREAM_TOKEN_KEY = "bunny-key";
    const bunny = resolveVideoPlayback("abc-123-vid");
    expect(bunny?.kind).toBe("iframe");
    expect(bunny?.provider).toBe("bunny");
    expect(bunny?.signed).toBe(true);
  });

  it("falls back safely to local uploads when Cloudinary credentials are not set", async () => {
    process.env.MEDIA_STORAGE_DRIVER = "cloudinary";
    process.env.CLOUDINARY_CLOUD_NAME = "your-cloud-name";

    const coverUrl = await putPublicCover(
      "test-cover.png",
      Buffer.from("fake-png-bytes"),
      "image/png"
    );
    expect(coverUrl.startsWith("/api/media/covers/")).toBe(true);

    const videoRes = await putMediaVideo(
      "test-teaser.mp4",
      Buffer.from("fake-mp4-bytes")
    );
    expect(videoRes.provider).toBe("local");
    expect(videoRes.videoRef.startsWith("/api/media/videos/")).toBe(true);

    // Clean up test files created under public/uploads
    await fs.unlink(
      path.resolve(
        process.cwd(),
        "public",
        "uploads",
        coverUrl.replace("/api/media/", "")
      )
    );
    await fs.unlink(
      path.resolve(
        process.cwd(),
        "public",
        "uploads",
        videoRes.videoRef.replace("/api/media/", "")
      )
    );
  });
});
