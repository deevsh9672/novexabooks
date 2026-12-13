import { NextResponse } from "next/server";
import { getVerifiedReaderContext } from "@/server/services/auth.service";
import { readDemoDb, writeDemoDb } from "@/server/lib/demo-store";

export async function POST() {
  const ctx = await getVerifiedReaderContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (ctx.isDemo) {
    const db = readDemoDb();
    const grant = db.accessGrants.find(
      (g) => g._id === String(ctx.grant._id)
    );
    if (grant) {
      grant.activeSessions = grant.activeSessions.filter(
        (s) => s.sessionId === ctx.sessionId
      );
      writeDemoDb(db);
      return NextResponse.json({
        ok: true,
        activeSessionsCount: grant.activeSessions.length,
      });
    }
    return NextResponse.json({ error: "Grant not found" }, { status: 404 });
  }

  ctx.grant.activeSessions = ctx.grant.activeSessions.filter(
    (s) => s.sessionId === ctx.sessionId
  );
  await ctx.grant.save();

  return NextResponse.json({
    ok: true,
    activeSessionsCount: ctx.grant.activeSessions.length,
  });
}
