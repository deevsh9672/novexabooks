import { NextResponse } from "next/server";
import { tryConnectDB } from "@/server/lib/db";
import { readDemoDb, writeDemoDb } from "@/server/lib/demo-store";
import { requireAdmin } from "@/server/services/auth.service";
import {
  adminWithdrawalPatchSchema,
  idParamSchema,
} from "@/server/lib/validation";
import { Creator, CreatorWithdrawal } from "@/server/models";
import { round2 } from "@/lib/pricing";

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
    return NextResponse.json({ error: "Invalid withdrawal ID" }, { status: 400 });
  }
  const rawBody = await req.json();
  const parsedBody = adminWithdrawalPatchSchema.safeParse(rawBody);
  if (!parsedBody.success) {
    return NextResponse.json({ error: "Invalid status" }, { status: 400 });
  }
  const body = parsedBody.data;

  const conn = await tryConnectDB();
  if (!conn) {
    const db = readDemoDb();
    const wd = db.creatorWithdrawals.find((w) => w._id === id);
    if (!wd) {
      return NextResponse.json(
        { error: "Withdrawal request not found" },
        { status: 404 }
      );
    }
    const prevStatus = wd.status;
    if (prevStatus === "paid" || prevStatus === "rejected") {
      return NextResponse.json(
        { error: "Withdrawal has already been finalized." },
        { status: 400 }
      );
    }

    wd.status = body.status;
    if (body.utrReference) wd.utrReference = body.utrReference.trim();
    if (body.adminNote) wd.adminNote = body.adminNote.trim();
    if (body.status === "paid" || body.status === "rejected") {
      wd.processedAt = new Date().toISOString();
    }

    const creator = db.creators.find((c) => c._id === wd.creatorId);
    if (creator) {
      if (body.status === "paid") {
        creator.stats.pendingWithdrawalInr = round2(
          Math.max(0, creator.stats.pendingWithdrawalInr - wd.amountInr)
        );
        creator.stats.completedPayoutInr = round2(
          creator.stats.completedPayoutInr + wd.amountInr
        );
      } else if (body.status === "rejected") {
        creator.stats.pendingWithdrawalInr = round2(
          Math.max(0, creator.stats.pendingWithdrawalInr - wd.amountInr)
        );
        creator.stats.availableBalanceInr = round2(
          creator.stats.availableBalanceInr + wd.amountInr
        );
      }
    }

    writeDemoDb(db);
    return NextResponse.json({ ok: true, withdrawal: wd });
  }

  const wd = await CreatorWithdrawal.findById(id);
  if (!wd) {
    return NextResponse.json(
      { error: "Withdrawal request not found" },
      { status: 404 }
    );
  }
  if (wd.status === "paid" || wd.status === "rejected") {
    return NextResponse.json(
      { error: "Withdrawal has already been finalized." },
      { status: 400 }
    );
  }

  wd.status = body.status;
  if (body.utrReference) wd.utrReference = body.utrReference.trim();
  if (body.adminNote) wd.adminNote = body.adminNote.trim();
  if (body.status === "paid" || body.status === "rejected") {
    wd.processedAt = new Date();
  }
  await wd.save();

  if (body.status === "paid") {
    await Creator.updateOne(
      { _id: wd.creatorId },
      {
        $inc: {
          "stats.pendingWithdrawalInr": -wd.amountInr,
          "stats.completedPayoutInr": wd.amountInr,
        },
      }
    );
  } else if (body.status === "rejected") {
    await Creator.updateOne(
      { _id: wd.creatorId },
      {
        $inc: {
          "stats.pendingWithdrawalInr": -wd.amountInr,
          "stats.availableBalanceInr": wd.amountInr,
        },
      }
    );
  }

  return NextResponse.json({ ok: true, withdrawal: wd });
}
