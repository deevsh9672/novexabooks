import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { tryConnectDB } from "@/server/lib/db";
import { readDemoDb, writeDemoDb } from "@/server/lib/demo-store";
import { requireAdmin } from "@/server/services/auth.service";
import { Review } from "@/server/models";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const { approved } = (await req.json()) as { approved: boolean };

  const conn = await tryConnectDB();
  if (!conn) {
    const db = readDemoDb();
    const review = db.reviews.find((r) => r._id === id);
    if (!review) {
      return NextResponse.json({ error: "Review not found" }, { status: 404 });
    }
    review.approved = Boolean(approved);
    writeDemoDb(db);
    revalidatePath("/");
    return NextResponse.json({ review });
  }

  const review = await Review.findByIdAndUpdate(
    id,
    { $set: { approved: Boolean(approved) } },
    { new: true }
  );
  revalidatePath("/");
  return NextResponse.json({ review });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const conn = await tryConnectDB();
  if (!conn) {
    const db = readDemoDb();
    db.reviews = db.reviews.filter((r) => r._id !== id);
    writeDemoDb(db);
    revalidatePath("/");
    return NextResponse.json({ ok: true });
  }

  await Review.findByIdAndDelete(id);
  revalidatePath("/");
  return NextResponse.json({ ok: true });
}
