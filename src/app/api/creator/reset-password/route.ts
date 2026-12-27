import { NextResponse } from "next/server";
import { checkRateLimit, getClientIp } from "@/server/lib/rate-limit";
import { resolveSiteOrigin } from "@/server/lib/env";
import { safeApiError } from "@/server/lib/security";
import { creatorResetPasswordSchema } from "@/server/lib/validation";
import { resetCreatorPasswordWithToken } from "@/server/services/creator.service";
import {
  diagnoseEmailDeliveryError,
  sendPasswordChangedEmail,
} from "@/server/services/email.service";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`creator-reset:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many attempts. Please wait a few minutes." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = creatorResetPasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid reset request" },
        { status: 400 }
      );
    }

    const updated = await resetCreatorPasswordWithToken(
      parsed.data.token,
      parsed.data.password
    );

    let emailSent = false;
    let emailWarning = "";
    try {
      const { siteUrl } = resolveSiteOrigin(req);
      await sendPasswordChangedEmail({
        to: updated.email,
        customerName: updated.name,
        accountLabel: "Creator Club Account",
        loginUrl: `${siteUrl.replace(/\/+$/, "")}/creator-club`,
      });
      emailSent = true;
    } catch (mailErr) {
      console.error("Creator password reset notification failed:", mailErr);
      emailWarning = diagnoseEmailDeliveryError(mailErr);
    }

    return NextResponse.json({
      ok: true,
      emailSent,
      ...(emailWarning ? { emailWarning } : {}),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Reset failed";
    return NextResponse.json(
      {
        error:
          msg === "INVALID_OR_EXPIRED_TOKEN"
            ? "Reset link is invalid or expired. Please request a new one."
            : safeApiError(err, "Password reset failed"),
      },
      { status: 400 }
    );
  }
}
