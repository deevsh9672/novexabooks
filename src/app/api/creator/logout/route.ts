import { NextResponse } from "next/server";
import { CREATOR_COOKIE_NAME } from "@/server/services/creator.service";

export async function POST() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(CREATOR_COOKIE_NAME);
  return res;
}
