import { NextResponse } from "next/server";
import { requireAdmin } from "@/server/services/auth.service";
import { reissueAccessLinkForOrder } from "@/server/services/order.service";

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
    const result = await reissueAccessLinkForOrder(id);
    return NextResponse.json(result);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Resend failed";
    return NextResponse.json({ error: msg }, { status: 400 });
  }
}
