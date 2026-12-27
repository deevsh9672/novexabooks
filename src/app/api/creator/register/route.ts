import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/server/lib/rate-limit";
import { resolveSiteOrigin } from "@/server/lib/env";
import { safeApiError } from "@/server/lib/security";
import { creatorRegisterSchema } from "@/server/lib/validation";
import {
  CREATOR_COOKIE_NAME,
  createCreatorSessionToken,
  registerCreator,
} from "@/server/services/creator.service";

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`creator-reg:${ip}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many registration attempts. Please try again later." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  try {
    const body = await req.json();
    const parsed = creatorRegisterSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const creator = await registerCreator(parsed.data);
    const token = createCreatorSessionToken(creator._id, creator.creatorSlug);
    const { isHttps } = resolveSiteOrigin(req);

    const res = NextResponse.json({ ok: true, creator }, { status: 201 });
    res.cookies.set(CREATOR_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });
    return res;
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Registration failed";
    if (msg === "EMAIL_EXISTS") {
      return NextResponse.json(
        { error: "An account with this email already exists. Please log in." },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: safeApiError(err, "Registration failed") },
      { status: 400 }
    );
  }
}
