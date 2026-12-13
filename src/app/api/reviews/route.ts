import { NextResponse } from "next/server";
import { tryConnectDB } from "@/server/lib/db";
import { newDemoId, readDemoDb, writeDemoDb } from "@/server/lib/demo-store";
import { checkRateLimit, getClientIp } from "@/server/lib/rate-limit";
import { reviewSubmitSchema } from "@/server/lib/validation";
import { Review } from "@/server/models";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`review:${ip}`, 5, 60 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
    }

    const body = await req.json();
    const parsed = reviewSubmitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid review" },
        { status: 400 }
      );
    }

    const conn = await tryConnectDB();
    if (!conn) {
      const db = readDemoDb();
      db.reviews.unshift({
        _id: newDemoId(),
        productId: parsed.data.productId,
        name: parsed.data.name,
        city: parsed.data.city,
        rating: parsed.data.rating,
        text: parsed.data.text,
        approved: false,
        createdAt: new Date().toISOString(),
      });
      writeDemoDb(db);
      return NextResponse.json({ ok: true }, { status: 201 });
    }

    await Review.create({
      productId: parsed.data.productId,
      name: parsed.data.name,
      city: parsed.data.city,
      rating: parsed.data.rating,
      text: parsed.data.text,
      approved: false,
    });

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Failed to save review" }, { status: 500 });
  }
}
