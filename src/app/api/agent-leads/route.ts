import { NextResponse } from "next/server";
import { tryConnectDB } from "@/server/lib/db";
import { newDemoId, readDemoDb, writeDemoDb } from "@/server/lib/demo-store";
import { checkRateLimit, getClientIp } from "@/server/lib/rate-limit";
import { agentLeadSchema } from "@/server/lib/validation";
import { sha256 } from "@/server/lib/crypto";
import { AgentLead } from "@/server/models";

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`agent-lead:${ip}`, 10, 15 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: "Too many submissions. Please try again later." },
        { status: 429 }
      );
    }

    const body = await req.json();
    const parsed = agentLeadSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid details" },
        { status: 400 }
      );
    }

    const aadhaarDigits = parsed.data.aadhaarNumber;
    const aadhaarMasked = `XXXX-XXXX-${aadhaarDigits.slice(-4)}`;
    const aadhaarHash = sha256(aadhaarDigits);

    const conn = await tryConnectDB();
    if (!conn) {
      const db = readDemoDb();
      db.agentLeads.unshift({
        _id: newDemoId(),
        name: parsed.data.name,
        aadhaarMasked,
        aadhaarHash,
        phone: parsed.data.phone,
        city: parsed.data.city,
        status: "new",
        createdAt: new Date().toISOString(),
      });
      writeDemoDb(db);
      return NextResponse.json(
        {
          ok: true,
          message:
            "Application received! Our partner onboarding team will call you shortly.",
        },
        { status: 201 }
      );
    }

    await AgentLead.create({
      name: parsed.data.name,
      aadhaarMasked,
      aadhaarHash,
      phone: parsed.data.phone,
      city: parsed.data.city,
      status: "new",
    });

    return NextResponse.json(
      {
        ok: true,
        message:
          "Application received! Our partner onboarding team will call you shortly.",
      },
      { status: 201 }
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to submit application right now." },
      { status: 500 }
    );
  }
}
