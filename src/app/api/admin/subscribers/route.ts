import { NextResponse } from "next/server";
import { tryConnectDB } from "@/server/lib/db";
import { readDemoDb } from "@/server/lib/demo-store";
import { requireAdmin } from "@/server/services/auth.service";
import { Subscriber } from "@/server/models";

export async function GET() {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const conn = await tryConnectDB();
  if (!conn) {
    return NextResponse.json({ subscribers: readDemoDb().subscribers });
  }

  const subscribers = await Subscriber.find()
    .sort({ createdAt: -1 })
    .limit(1000)
    .lean();
  return NextResponse.json({ subscribers });
}
