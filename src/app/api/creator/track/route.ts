import { NextResponse } from "next/server";
import { resolveSiteOrigin } from "@/server/lib/env";
import { checkRateLimit, getClientIp } from "@/server/lib/rate-limit";
import { creatorTrackSchema } from "@/server/lib/validation";
import {
  ATTRIBUTION_COOKIE_NAME,
  recordCreatorLinkClick,
} from "@/server/services/creator.service";

export async function POST(req: Request) {
  try {
    const rl = checkRateLimit(`creator-track:${getClientIp(req)}`, 60, 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json({ ok: false }, { status: 429 });
    }

    const body = await req.json();
    const parsed = creatorTrackSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const slug = parsed.data.creatorSlug;
    const rawSrc = parsed.data.src;
    const src =
      rawSrc === "instagram" || rawSrc === "facebook" || rawSrc === "youtube"
        ? rawSrc
        : "direct";

    const creator = await recordCreatorLinkClick(slug);
    const { isHttps } = resolveSiteOrigin(req);

    const res = NextResponse.json({
      ok: Boolean(creator),
      creatorName: creator?.name || "",
      creatorSlug: slug,
      src,
    });

    if (creator) {
      res.cookies.set(
        ATTRIBUTION_COOKIE_NAME,
        JSON.stringify({ slug, src }),
        {
          httpOnly: false,
          sameSite: "lax",
          secure: isHttps,
          path: "/",
          maxAge: 60 * 60 * 24 * 30,
        }
      );
    }
    return res;
  } catch {
    return NextResponse.json({ ok: false }, { status: 400 });
  }
}
