import { NextResponse } from "next/server";
import { getVerifiedReaderContext } from "@/server/services/auth.service";
import { readerProgressSchema } from "@/server/lib/validation";
import { readDemoDb, writeDemoDb } from "@/server/lib/demo-store";

export async function POST(req: Request) {
  const ctx = await getVerifiedReaderContext();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = readerProgressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid page number" }, { status: 400 });
  }

  const nextPage = Math.min(
    parsed.data.lastPage,
    ctx.product.totalPages || 2000
  );

  if (ctx.isDemo) {
    const db = readDemoDb();
    const grant = db.accessGrants.find(
      (g) => g._id === String(ctx.grant._id)
    );
    if (grant) {
      grant.lastPage = nextPage;
      writeDemoDb(db);
    }
    return NextResponse.json({ ok: true, lastPage: nextPage });
  }

  ctx.grant.lastPage = nextPage;
  await ctx.grant.save();

  return NextResponse.json({ ok: true, lastPage: ctx.grant.lastPage });
}
