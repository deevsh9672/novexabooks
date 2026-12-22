import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/server/lib/rate-limit";
import { resolveSiteOrigin } from "@/server/lib/env";
import { creatorLoginSchema } from "@/server/lib/validation";
import {
  CREATOR_COOKIE_NAME,
  createCreatorSessionToken,
  loginCreator,
} from "@/server/services/creator.service";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`creator-login:${ip}`, 15, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many login attempts. Please wait 15 minutes." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = await req.json();
    const parsed = creatorLoginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid credentials" },
        { status: 400 }
      );
    }

    const creator = await loginCreator(parsed.data.email, parsed.data.password);
    const token = createCreatorSessionToken(creator._id, creator.creatorSlug);
    const { isHttps } = resolveSiteOrigin(req);

    const res = NextResponse.json({ ok: true, creator });
    res.cookies.set(CREATOR_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Login failed";
    if (msg === "ACCOUNT_BLOCKED") {
      return NextResponse.json(
        { error: "Your Creator Club account has been blocked by admin." },
        { status: 403 }
      );
    }
    return NextResponse.json(
      { error: "Invalid email or password" },
      { status: 401 }
    );
  }
}
