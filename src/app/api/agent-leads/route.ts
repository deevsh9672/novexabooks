import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { tryConnectDB } from "@/server/lib/db";
import { newDemoId, readDemoDb, writeDemoDb } from "@/server/lib/demo-store";
import { checkRateLimit, getClientIp } from "@/server/lib/rate-limit";
import { agentLeadSchema } from "@/server/lib/validation";
import { resolveSiteOrigin } from "@/server/lib/env";
import { escapeRegex } from "@/server/lib/security";
import { sha256 } from "@/server/lib/crypto";
import { AgentLead } from "@/server/models";
import { getVerifiedReaderContext } from "@/server/services/auth.service";

const AGENT_COOKIE = "novexabooks_agent_submitted";

function normalizeLast10(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return digits.length >= 10 ? digits.slice(-10) : digits;
}

function withSubmittedCookie(res: NextResponse, isHttps = false): NextResponse {
  res.cookies.set(AGENT_COOKIE, "1", {
    httpOnly: false,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
  return res;
}

export async function GET(req: Request) {
  try {
    const cookieStore = await cookies();
    if (cookieStore.get(AGENT_COOKIE)?.value === "1") {
      return NextResponse.json({ submitted: true });
    }

    const ctx = await getVerifiedReaderContext().catch(() => null);
    if (!ctx) {
      return NextResponse.json({ submitted: false });
    }

    const userId = String(ctx.user._id);
    const userEmail = ctx.user.email.toLowerCase();
    const userPhoneTail = normalizeLast10(ctx.user.phone || "");

    const conn = await tryConnectDB();
    if (!conn) {
      const db = readDemoDb();
      const found = db.agentLeads.some(
        (l) =>
          (l.userId && l.userId === userId) ||
          (l.userEmail && l.userEmail.toLowerCase() === userEmail) ||
          (userPhoneTail && normalizeLast10(l.phone) === userPhoneTail)
      );
      if (found) {
        return withSubmittedCookie(NextResponse.json({ submitted: true }));
      }
      return NextResponse.json({ submitted: false });
    }

    const { isHttps } = resolveSiteOrigin(req);
    const orFilters: Record<string, unknown>[] = [{ userId }, { userEmail }];
    if (userPhoneTail) {
      orFilters.push({ phone: { $regex: `${escapeRegex(userPhoneTail)}$` } });
    }
    const existing = await AgentLead.findOne({ $or: orFilters }).lean();
    if (existing) {
      return withSubmittedCookie(NextResponse.json({ submitted: true }), isHttps);
    }
    return NextResponse.json({ submitted: false });
  } catch {
    return NextResponse.json({ submitted: false });
  }
}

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

    const cookieStore = await cookies();
    if (cookieStore.get(AGENT_COOKIE)?.value === "1") {
      return withSubmittedCookie(
        NextResponse.json(
          {
            error: "You have already submitted your Agent Partner application.",
            alreadySubmitted: true,
          },
          { status: 409 }
        )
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
    const phoneTail = normalizeLast10(parsed.data.phone);

    const ctx = await getVerifiedReaderContext().catch(() => null);
    const userId = ctx ? String(ctx.user._id) : undefined;
    const userEmail = ctx ? ctx.user.email.toLowerCase() : undefined;

    const conn = await tryConnectDB();
    if (!conn) {
      const db = readDemoDb();
      const duplicate = db.agentLeads.find(
        (l) =>
          l.aadhaarHash === aadhaarHash ||
          (phoneTail && normalizeLast10(l.phone) === phoneTail) ||
          (userId && l.userId === userId) ||
          (userEmail && l.userEmail?.toLowerCase() === userEmail)
      );
      if (duplicate) {
        return withSubmittedCookie(
          NextResponse.json(
            {
              error:
                "You have already submitted your Agent Partner application with these details.",
              alreadySubmitted: true,
            },
            { status: 409 }
          )
        );
      }

      db.agentLeads.unshift({
        _id: newDemoId(),
        userId,
        userEmail,
        name: parsed.data.name,
        aadhaarMasked,
        aadhaarHash,
        phone: parsed.data.phone,
        city: parsed.data.city,
        status: "new",
        createdAt: new Date().toISOString(),
      });
      writeDemoDb(db);
      return withSubmittedCookie(
        NextResponse.json(
          {
            ok: true,
            message:
              "Application received! Our partner onboarding team will call you shortly.",
          },
          { status: 201 }
        )
      );
    }

    const { isHttps } = resolveSiteOrigin(req);
    const orFilters: Record<string, unknown>[] = [{ aadhaarHash }];
    if (phoneTail) {
      orFilters.push({ phone: { $regex: `${escapeRegex(phoneTail)}$` } });
    }
    if (userId) orFilters.push({ userId });
    if (userEmail) orFilters.push({ userEmail });

    const duplicate = await AgentLead.findOne({ $or: orFilters }).lean();
    if (duplicate) {
      return withSubmittedCookie(
        NextResponse.json(
          {
            error:
              "You have already submitted your Agent Partner application with these details.",
            alreadySubmitted: true,
          },
          { status: 409 }
        ),
        isHttps
      );
    }

    await AgentLead.create({
      userId,
      userEmail,
      name: parsed.data.name,
      aadhaarMasked,
      aadhaarHash,
      phone: parsed.data.phone,
      city: parsed.data.city,
      status: "new",
    });

    return withSubmittedCookie(
      NextResponse.json(
        {
          ok: true,
          message:
            "Application received! Our partner onboarding team will call you shortly.",
        },
        { status: 201 }
      ),
      isHttps
    );
  } catch {
    return NextResponse.json(
      { error: "Unable to submit application right now." },
      { status: 500 }
    );
  }
}
