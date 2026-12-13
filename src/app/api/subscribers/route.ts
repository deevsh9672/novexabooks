import { NextResponse } from "next/server";
import { tryConnectDB } from "@/server/lib/db";
import { newDemoId, readDemoDb, writeDemoDb } from "@/server/lib/demo-store";
import { checkRateLimit, getClientIp } from "@/server/lib/rate-limit";
import { subscriberSchema } from "@/server/lib/validation";
import { Subscriber } from "@/server/models";
import { brandConfig } from "@/config/brand";
import { sendWelcomeSubscriberEmail } from "@/server/services/email.service";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`sub:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json({ error: "Too many requests" }, { status: 429 });
    }

    const body = await req.json();
    const parsed = subscriberSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid email" },
        { status: 400 }
      );
    }

    const conn = await tryConnectDB();
    if (!conn) {
      const db = readDemoDb();
      if (!db.subscribers.some((s) => s.email === parsed.data.email)) {
        db.subscribers.unshift({
          _id: newDemoId(),
          email: parsed.data.email,
          source: parsed.data.source,
          createdAt: new Date().toISOString(),
        });
        writeDemoDb(db);
      }
    } else {
      await Subscriber.findOneAndUpdate(
        { email: parsed.data.email },
        { $setOnInsert: { email: parsed.data.email, source: parsed.data.source } },
        { upsert: true }
      );
    }

    const checkoutUrl = `${brandConfig.siteUrl.replace(/\/+$/, "")}/checkout`;
    await sendWelcomeSubscriberEmail({
      to: parsed.data.email,
      checkoutUrl,
      couponCode: "SOVEREIGN10",
    }).catch((err) => console.error("Welcome email warning:", err));

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Subscription failed" }, { status: 500 });
  }
}
