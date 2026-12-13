import { NextResponse } from "next/server";
import { tryConnectDB } from "@/server/lib/db";
import { readDemoDb, writeDemoDb } from "@/server/lib/demo-store";
import { requireAdmin } from "@/server/services/auth.service";
import { AgentLead } from "@/server/models";

export async function GET() {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const conn = await tryConnectDB();
  if (!conn) {
    return NextResponse.json({ leads: readDemoDb().agentLeads });
  }

  const leads = await AgentLead.find().sort({ createdAt: -1 }).limit(300).lean();
  return NextResponse.json({ leads });
}

export async function PATCH(req: Request) {
  try {
    await requireAdmin();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id, status } = (await req.json()) as {
    id?: string;
    status?: "new" | "contacted" | "approved";
  };
  if (!id || !status || !["new", "contacted", "approved"].includes(status)) {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const conn = await tryConnectDB();
  if (!conn) {
    const db = readDemoDb();
    const lead = db.agentLeads.find((l) => l._id === id);
    if (!lead) return NextResponse.json({ error: "Not found" }, { status: 404 });
    lead.status = status;
    writeDemoDb(db);
    return NextResponse.json({ lead });
  }

  const lead = await AgentLead.findByIdAndUpdate(
    id,
    { $set: { status } },
    { new: true }
  );
  return NextResponse.json({ lead });
}
