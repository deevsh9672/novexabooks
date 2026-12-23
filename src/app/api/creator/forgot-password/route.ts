import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/server/lib/rate-limit";
import { resolveSiteOrigin } from "@/server/lib/env";
import { creatorForgotPasswordSchema } from "@/server/lib/validation";
import { createCreatorPasswordResetToken } from "@/server/services/creator.service";
import {
  diagnoseEmailDeliveryError,
  sendPasswordResetEmail,
} from "@/server/services/email.service";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`creator-forgot:${ip}`, 5, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many reset requests. Please try again in 15 minutes." },
        { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
      );
    }

    const body = await req.json();
    const parsed = creatorForgotPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email address" },
        { status: 400 }
      );
    }

    const issued = await createCreatorPasswordResetToken(parsed.data.email);
    if (issued) {
      const { siteUrl } = resolveSiteOrigin(req);
      const resetUrl = `${siteUrl.replace(/\/+$/, "")}/creator-club?resetToken=${encodeURIComponent(issued.token)}`;
      try {
        await sendPasswordResetEmail({
          to: issued.email,
          customerName: issued.name,
          accountLabel: "Creator Club Account",
          resetUrl,
        });
      } catch (mailErr) {
        console.error("Creator forgot password email failed:", mailErr);
        return NextResponse.json(
          { error: diagnoseEmailDeliveryError(mailErr) },
          { status: 502 }
        );
      }
    }

    return NextResponse.json({
      ok: true,
      message:
        "If a Creator Club account exists for that email, a password reset link has been sent to your inbox.",
    });
  } catch (err) {
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Could not send password reset email",
      },
      { status: 500 }
    );
  }
}
