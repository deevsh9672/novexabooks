import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { tryConnectDB } from "@/server/lib/db";
import { readDemoDb, writeDemoDb } from "@/server/lib/demo-store";
import { requireAdmin } from "@/server/services/auth.service";
import { idParamSchema, productUpsertSchema } from "@/server/lib/validation";
import { Product } from "@/server/models";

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
  const parsedId = idParamSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid product ID" }, { status: 400 });
  }
  const body = await req.json();

  const parsed = productUpsertSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid update" },
      { status: 400 }
    );
  }

  const conn = await tryConnectDB();
  if (!conn) {
    const db = readDemoDb();
    const idx = db.products.findIndex((p) => p._id === id);
    if (idx === -1) {
      return NextResponse.json({ error: "Product not found" }, { status: 404 });
    }
    db.products[idx] = { ...db.products[idx], ...parsed.data };
    writeDemoDb(db);
    revalidatePath("/", "page");
    revalidatePath("/shop");
    revalidatePath("/book/[creatorSlug]", "page");
    return NextResponse.json({ product: db.products[idx] });
  }

  const product = await Product.findByIdAndUpdate(
    parsedId.data,
    { $set: parsed.data },
    { new: true }
  );
  if (!product) {
    return NextResponse.json({ error: "Product not found" }, { status: 404 });
  }

  revalidatePath("/");
  revalidatePath("/shop");
  revalidatePath("/book/[creatorSlug]", "page");
  return NextResponse.json({ product });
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
  const parsedId = idParamSchema.safeParse(id);
  if (!parsedId.success) {
    return NextResponse.json({ error: "Invalid product ID" }, { status: 400 });
  }
  const conn = await tryConnectDB();
  if (!conn) {
    const db = readDemoDb();
    db.products = db.products.filter((p) => p._id !== parsedId.data);
    writeDemoDb(db);
    revalidatePath("/", "page");
    revalidatePath("/shop");
    revalidatePath("/book/[creatorSlug]", "page");
    return NextResponse.json({ ok: true });
  }

  await Product.findByIdAndDelete(parsedId.data);
  revalidatePath("/");
  revalidatePath("/shop");
  revalidatePath("/book/[creatorSlug]", "page");
  return NextResponse.json({ ok: true });
}
