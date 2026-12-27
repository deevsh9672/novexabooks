import { NextResponse } from "next/server";
import { getVerifiedReaderContext } from "@/server/services/auth.service";
import { setPasswordSchema } from "@/server/lib/validation";
import { checkRateLimit, getClientIp } from "@/server/lib/rate-limit";
import { hashPassword } from "@/server/lib/password";
import { readDemoDb, writeDemoDb } from "@/server/lib/demo-store";
import { resolveSiteOrigin } from "@/server/lib/env";
import {
  diagnoseEmailDeliveryError,
  sendPasswordChangedEmail,
} from "@/server/services/email.service";

export async function POST(req: Request) {
  const ctx = await getVerifiedReaderContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = checkRateLimit(`set-pwd:${getClientIp(req)}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json({ error: "Too many attempts. Please wait." }, { status: 429 });
  }

  const body = await req.json();
  const parsed = setPasswordSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid password" },
      { status: 400 }
    );
  }

  const pwdHash = hashPassword(parsed.data.password);
  let targetEmail = "";
  let targetName = "Reader";

  if (ctx.isDemo) {
    const db = readDemoDb();
    const user = db.users.find((u) => u._id === ctx.user._id);
    if (user) {
      user.passwordHash = pwdHash;
      targetEmail = user.email;
      targetName = user.name;
      writeDemoDb(db);
    }
  } else {
    ctx.user.passwordHash = pwdHash;
    await ctx.user.save();
    targetEmail = ctx.user.email;
    targetName = ctx.user.name;
  }

  let emailSent = false;
  let emailWarning = "";
  if (targetEmail) {
    try {
      const { siteUrl } = resolveSiteOrigin(req);
      await sendPasswordChangedEmail({
        to: targetEmail,
        customerName: targetName,
        accountLabel: "Book Reader Account",
        loginUrl: `${siteUrl.replace(/\/+$/, "")}/access`,
      });
      emailSent = true;
    } catch (err) {
      console.error("Password changed notification email failed:", err);
      emailWarning = diagnoseEmailDeliveryError(err);
    }
  }

  return NextResponse.json({
    ok: true,
    emailSent,
    ...(emailWarning ? { emailWarning } : {}),
  });
}
