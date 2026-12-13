import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { tryConnectDB } from "@/server/lib/db";
import { readDemoDb, writeDemoDb } from "@/server/lib/demo-store";
import { requireAdmin } from "@/server/services/auth.service";
import { siteSettingSchema } from "@/server/lib/validation";
import { SiteSetting } from "@/server/models";

export async function GET() {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const conn = await tryConnectDB();
  if (!conn) {
    return NextResponse.json({ settings: readDemoDb().settings });
  }

  const settings = await SiteSetting.findOneAndUpdate(
    { key: "default" },
    { $setOnInsert: { key: "default" } },
    { upsert: true, new: true }
  ).lean();
  return NextResponse.json({ settings });
}

export async function PUT(req: Request) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = siteSettingSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid settings" },
      { status: 400 }
    );
  }

  const conn = await tryConnectDB();
  if (!conn) {
    const db = readDemoDb();
    db.settings = {
      ...db.settings,
      ...parsed.data,
      announcementBar: parsed.data.announcementBar ?? db.settings.announcementBar,
      announcementBarHi:
        parsed.data.announcementBarHi ?? db.settings.announcementBarHi,
      heroTitleHi: parsed.data.heroTitleHi ?? db.settings.heroTitleHi,
      heroSubtitleHi: parsed.data.heroSubtitleHi ?? db.settings.heroSubtitleHi,
      socialLinks: parsed.data.socialLinks ?? db.settings.socialLinks,
      seo: parsed.data.seo ?? db.settings.seo,
    };
    writeDemoDb(db);
    revalidatePath("/");
    revalidatePath("/shop");
    return NextResponse.json({ settings: db.settings });
  }

  const settings = await SiteSetting.findOneAndUpdate(
    { key: "default" },
    { $set: parsed.data },
    { upsert: true, new: true }
  );

  revalidatePath("/");
  revalidatePath("/shop");
  return NextResponse.json({ settings });
}
