import { NextResponse } from "next/server";
import { getVerifiedReaderContext } from "@/server/services/auth.service";
import { setPasswordSchema } from "@/server/lib/validation";
import { hashPassword } from "@/server/lib/password";
import { readDemoDb, writeDemoDb } from "@/server/lib/demo-store";

export async function POST(req: Request) {
  const ctx = await getVerifiedReaderContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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

  if (ctx.isDemo) {
    const db = readDemoDb();
    const user = db.users.find((u) => u._id === ctx.user._id);
    if (user) {
      user.passwordHash = pwdHash;
      writeDemoDb(db);
    }
    return NextResponse.json({ ok: true });
  }

  ctx.user.passwordHash = pwdHash;
  await ctx.user.save();
  return NextResponse.json({ ok: true });
}
