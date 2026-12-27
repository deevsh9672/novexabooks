import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { tryConnectDB } from "@/server/lib/db";
import { newDemoId, readDemoDb, writeDemoDb } from "@/server/lib/demo-store";
import { requireAdmin } from "@/server/services/auth.service";
import { productUpsertSchema } from "@/server/lib/validation";
import { Product } from "@/server/models";

export async function GET() {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const conn = await tryConnectDB();
  if (!conn) {
    const db = readDemoDb();
    return NextResponse.json({ products: db.products });
  }

  const products = await Product.find().sort({ createdAt: -1 }).lean();
  return NextResponse.json({ products });
}

export async function POST(req: Request) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const parsed = productUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message || "Invalid product data" },
      { status: 400 }
    );
  }

  const conn = await tryConnectDB();
  if (!conn) {
    const db = readDemoDb();
    if (db.products.some((p) => p.slug === parsed.data.slug)) {
      return NextResponse.json(
        { error: "A product with this slug already exists" },
        { status: 400 }
      );
    }
    const product = {
      _id: newDemoId(),
      ...parsed.data,
      bonusVideoIds: parsed.data.bonusVideoIds || [],
      createdAt: new Date().toISOString(),
    };
    db.products.unshift(product);
    writeDemoDb(db);
    revalidatePath("/");
    revalidatePath("/shop");
    revalidatePath("/book/[creatorSlug]", "page");
    return NextResponse.json({ product }, { status: 201 });
  }

  const product = await Product.create(parsed.data);
  revalidatePath("/");
  revalidatePath("/shop");
  revalidatePath("/book/[creatorSlug]", "page");
  return NextResponse.json({ product }, { status: 201 });
}
