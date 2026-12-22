import { NextResponse } from "next/server";
import { creatorSocialLinkSchema } from "@/server/lib/validation";
import {
  disconnectCreatorSocialProfile,
  getVerifiedCreator,
  linkCreatorSocialProfile,
} from "@/server/services/creator.service";
import type { SocialPlatform } from "@/server/models";

export async function POST(req: Request) {
  const ctx = await getVerifiedCreator();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (ctx.creator.status === "blocked") {
    return NextResponse.json(
      { error: "Creator account is blocked" },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const parsed = creatorSocialLinkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid social profile details" },
        { status: 400 }
      );
    }

    const updated = await linkCreatorSocialProfile({
      creatorId: String(ctx.creator._id),
      platform: parsed.data.platform,
      handle: parsed.data.handle,
      profileUrl: parsed.data.profileUrl,
      followersCount: parsed.data.followersCount,
    });

    return NextResponse.json({ ok: true, creator: updated });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to link profile" },
      { status: 400 }
    );
  }
}

export async function DELETE(req: Request) {
  const ctx = await getVerifiedCreator();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const platform = searchParams.get("platform") as SocialPlatform | null;
  if (
    !platform ||
    !["instagram", "facebook", "youtube"].includes(platform)
  ) {
    return NextResponse.json({ error: "Invalid platform" }, { status: 400 });
  }

  const updated = await disconnectCreatorSocialProfile(
    String(ctx.creator._id),
    platform
  );
  return NextResponse.json({ ok: true, creator: updated });
}
