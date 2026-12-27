import { NextResponse } from "next/server";
import { resolveSiteOrigin } from "@/server/lib/env";
import { creatorChangePasswordSchema } from "@/server/lib/validation";
import { checkRateLimit, getClientIp } from "@/server/lib/rate-limit";
import { safeApiError } from "@/server/lib/security";
import {
  changeCreatorPassword,
  getVerifiedCreator,
} from "@/server/services/creator.service";
import {
  diagnoseEmailDeliveryError,
  sendPasswordChangedEmail,
} from "@/server/services/email.service";

export async function POST(req: Request) {
  try {
    const ctx = await getVerifiedCreator();
    if (!ctx) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rl = checkRateLimit(`creator-chpwd:${getClientIp(req)}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Too many attempts. Please wait." }, { status: 429 });
    }

    const body = await req.json();
    const parsed = creatorChangePasswordSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid password input" },
        { status: 400 }
      );
    }

    const updated = await changeCreatorPassword(
      String(ctx.creator._id),
      parsed.data.currentPassword,
      parsed.data.newPassword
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
      console.error("Creator change password notification failed:", mailErr);
      emailWarning = diagnoseEmailDeliveryError(mailErr);
    }

    return NextResponse.json({
      ok: true,
      emailSent,
      ...(emailWarning ? { emailWarning } : {}),
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to update password";
    return NextResponse.json(
      {
        error:
          msg === "INVALID_CURRENT_PASSWORD"
            ? "Current password is incorrect."
            : safeApiError(err, "Failed to update password"),
      },
      { status: msg === "INVALID_CURRENT_PASSWORD" ? 401 : 400 }
    );
  }
}
