import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/services/auth.service";
import { idParamSchema } from "@/server/lib/validation";
import { safeApiError } from "@/server/lib/security";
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
    const parsedId = idParamSchema.safeParse(id);
    if (!parsedId.success) {
      return NextResponse.json({ error: "Invalid order ID" }, { status: 400 });
    }
    const order = await markOrderRefundedByAdmin(parsedId.data);
    return NextResponse.json({ ok: true, order });
  } catch (err) {
    return NextResponse.json(
      { error: safeApiError(err, "Refund failed") },
      { status: 400 }
    );
  }
}
