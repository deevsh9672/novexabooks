import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/services/auth.service";
import { markOrderRefundedByAdmin } from "@/server/services/order.service";

export async function POST(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const order = await markOrderRefundedByAdmin(id);
    return NextResponse.json({ ok: true, order });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Refund failed";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
