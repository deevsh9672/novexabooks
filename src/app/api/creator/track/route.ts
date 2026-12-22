import { NextResponse } from "next/server";
import { resolveSiteOrigin } from "@/server/lib/env";
import {
  ATTRIBUTION_COOKIE_NAME,
  recordCreatorLinkClick,
} from "@/server/services/creator.service";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      creatorSlug?: string;
      src?: string;
    };
    const slug = (body.creatorSlug || "").trim().toLowerCase();
    const rawSrc = (body.src || "direct").trim().toLowerCase();
    const src =
      rawSrc === "instagram" || rawSrc === "facebook" || rawSrc === "youtube"
        ? rawSrc
        : "direct";

    if (!slug) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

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
