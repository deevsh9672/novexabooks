import { NextResponse } from "next/server";
import { readDemoDb } from "@/server/lib/demo-store";
import { CreatorWithdrawal } from "@/server/models";
import { creatorWithdrawalSchema } from "@/server/lib/validation";
import { checkRateLimit, getClientIp } from "@/server/lib/rate-limit";
import { safeApiError } from "@/server/lib/security";
import {
  getVerifiedCreator,
  requestCreatorWithdrawal,
} from "@/server/services/creator.service";

export async function GET() {
  const ctx = await getVerifiedCreator();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (ctx.isDemo) {
    const db = readDemoDb();
    const withdrawals = db.creatorWithdrawals.filter(
      (w) => w.creatorId === String(ctx.creator._id)
    );
    return NextResponse.json({ withdrawals });
  }

  const withdrawals = await CreatorWithdrawal.find({
    creatorId: ctx.creator._id,
  })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  return NextResponse.json({ withdrawals });
}

export async function POST(req: Request) {
  const ctx = await getVerifiedCreator();
  if (!ctx) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const rl = checkRateLimit(
    `creator-wd:${String(ctx.creator._id)}:${getClientIp(req)}`,
    10,
    15 * 60 * 1000
  );
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many withdrawal requests. Please wait." },
      { status: 429 }
    );
  }

  try {
    const body = await req.json();
    const parsed = creatorWithdrawalSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid withdrawal input" },
        { status: 400 }
      );
    }

    const res = await requestCreatorWithdrawal({
      creatorId: String(ctx.creator._id),
      ...parsed.data,
    });

    return NextResponse.json({ ok: true, ...res }, { status: 201 });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Withdrawal failed";
    if (msg === "INSUFFICIENT_BALANCE") {
      return NextResponse.json(
        { error: "Insufficient available commission balance for this request." },
        { status: 400 }
      );
    }
    if (msg === "UPI_REQUIRED") {
      return NextResponse.json(
        { error: "Please enter a valid UPI ID (e.g. name@upi)." },
        { status: 400 }
      );
    }
    if (msg === "BANK_DETAILS_REQUIRED") {
      return NextResponse.json(
        { error: "Please enter Bank Account Number and IFSC Code." },
        { status: 400 }
      );
    }
    if (msg === "ACCOUNT_BLOCKED") {
      return NextResponse.json(
        { error: "Your account is currently blocked by admin." },
        { status: 403 }
      );
    }
    return NextResponse.json(
      { error: safeApiError(err, "Withdrawal request failed") },
      { status: 400 }
    );
  }
}
