import { NextResponse } from "next/server";
import { tryConnectDB } from "@/server/lib/db";
import { readDemoDb, writeDemoDb } from "@/server/lib/demo-store";
import { requireAdmin } from "@/server/services/auth.service";
import {
  adminCreatorPatchSchema,
  idParamSchema,
} from "@/server/lib/validation";
import { Creator, type SocialPlatform } from "@/server/models";
import {
  ELIGIBILITY_THRESHOLDS,
  sanitizeCreatorForClient,
} from "@/server/services/creator.service";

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
    return NextResponse.json({ error: "Invalid creator ID" }, { status: 400 });
  }
  const rawBody = await req.json();
  const parsedBody = adminCreatorPatchSchema.safeParse(rawBody);
  if (!parsedBody.success) {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }
  const body = parsedBody.data;

  const conn = await tryConnectDB();
  if (!conn) {
    const db = readDemoDb();
    const creator = db.creators.find((c) => c._id === id);
    if (!creator) {
      return NextResponse.json({ error: "Creator not found" }, { status: 404 });
    }

    if (body.action === "block") creator.status = "blocked";
    if (body.action === "unblock") creator.status = "active";
    if (body.action === "reject") {
      creator.eligibilityStatus = "not_eligible";
      for (const plat of ["instagram", "facebook", "youtube"] as SocialPlatform[]) {
        if (creator.socialAccounts[plat].connected) {
          creator.socialAccounts[plat].verifiedBy = "admin";
          creator.socialAccounts[plat].eligible = false;
        }
      }
    }
    if (body.action === "approve") {
      for (const plat of ["instagram", "facebook", "youtube"] as SocialPlatform[]) {
        const acc = creator.socialAccounts[plat];
        if (typeof body.followersOverride?.[plat] === "number") {
          acc.followersCount = body.followersOverride[plat]!;
        }
        if (acc.connected) {
          acc.verifiedBy = "admin";
          acc.eligible = acc.followersCount >= ELIGIBILITY_THRESHOLDS[plat];
        }
      }
      creator.eligibilityStatus = "eligible";
    }
    if (body.adminNote !== undefined) creator.adminNote = body.adminNote;

    writeDemoDb(db);
    return NextResponse.json({
      ok: true,
      creator: sanitizeCreatorForClient(creator),
    });
  }

  const creator = await Creator.findById(id);
  if (!creator) {
    return NextResponse.json({ error: "Creator not found" }, { status: 404 });
  }

  if (body.action === "block") creator.status = "blocked";
  if (body.action === "unblock") creator.status = "active";
  if (body.action === "reject") {
    creator.eligibilityStatus = "not_eligible";
    for (const plat of ["instagram", "facebook", "youtube"] as SocialPlatform[]) {
      if (creator.socialAccounts[plat].connected) {
        creator.socialAccounts[plat].verifiedBy = "admin";
        creator.socialAccounts[plat].eligible = false;
      }
    }
  }
  if (body.action === "approve") {
    for (const plat of ["instagram", "facebook", "youtube"] as SocialPlatform[]) {
      const acc = creator.socialAccounts[plat];
      if (typeof body.followersOverride?.[plat] === "number") {
        acc.followersCount = body.followersOverride[plat]!;
      }
      if (acc.connected) {
        acc.verifiedBy = "admin";
        acc.eligible = acc.followersCount >= ELIGIBILITY_THRESHOLDS[plat];
      }
    }
    creator.eligibilityStatus = "eligible";
  }
  if (body.adminNote !== undefined) creator.adminNote = body.adminNote;

  await creator.save();
  return NextResponse.json({
    ok: true,
    creator: sanitizeCreatorForClient(creator),
  });
}
