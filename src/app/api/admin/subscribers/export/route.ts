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
  const subscribers = !conn
    ? readDemoDb().subscribers
    : await Subscriber.find().sort({ createdAt: -1 }).lean();

  const escapeCsv = (val: string) => `"${val.replace(/"/g, '""')}"`;
  const rows = [
    "email,source,createdAt",
    ...subscribers.map(
      (s) =>
        `${escapeCsv(s.email)},${escapeCsv(s.source)},${escapeCsv(
          new Date(s.createdAt).toISOString()
        )}`
    ),
  ];

  return new NextResponse(rows.join("\n"), {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="subscribers.csv"',
    },
  });
}
