import { NextResponse } from "next/server";
import {
  getVerifiedReaderContext,
  READER_COOKIE_NAME,
} from "@/server/services/auth.service";
import { readDemoDb, writeDemoDb } from "@/server/lib/demo-store";
import { AccessGrant } from "@/server/models";

export async function POST() {
  const ctx = await getVerifiedReaderContext();
  if (ctx) {
    if (ctx.isDemo) {
      const db = readDemoDb();
      const grant = db.accessGrants.find(
        (g) => g._id === String(ctx.grant._id)
      );
      if (grant) {
        grant.activeSessions = grant.activeSessions.filter(
          (s) => s.sessionId !== ctx.sessionId
        );
        writeDemoDb(db);
      }
    } else {
      await AccessGrant.updateOne(
        { _id: ctx.grant._id },
        { $pull: { activeSessions: { sessionId: ctx.sessionId } } }
      ).catch(() => {});
    }
  }

  const res = NextResponse.json({ ok: true });
  res.cookies.delete(READER_COOKIE_NAME);
  return res;
}
