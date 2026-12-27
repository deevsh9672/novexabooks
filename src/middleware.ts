import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isAllowedRequestOrigin } from "@/server/lib/origin";

const BLOCKED_PATH_PATTERNS = [
  /^\/\.env/i,
  /^\/\.git/i,
  /^\/\.htaccess/i,
  /^\/storage(?:\/|$)/i,
  /^\/backups?(?:\/|$)/i,
  /^\/deploy(?:\/|$)/i,
  /\.bundle$/i,
  /\.backup$/i,
  /dev-demo-db\.json$/i,
];

const CSRF_EXEMPT_PREFIXES = [
  "/api/webhooks/razorpay",
  "/api/webhooks/cashfree",
  "/api/webhooks/meta-comments",
  "/api/cron/",
];

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (BLOCKED_PATH_PATTERNS.some((re) => re.test(pathname))) {
    return new NextResponse("Not Found", { status: 404 });
  }

  if (pathname.startsWith("/api/")) {
    const isExempt = CSRF_EXEMPT_PREFIXES.some((p) => pathname.startsWith(p));

    if (req.method === "OPTIONS") {
      if (!isAllowedRequestOrigin(req)) {
        return NextResponse.json({ error: "CORS denied" }, { status: 403 });
      }
      return new NextResponse(null, { status: 204 });
    }

    const originHeader = req.headers.get("origin");
    if (!isExempt && originHeader && !isAllowedRequestOrigin(req)) {
      return NextResponse.json(
        { error: "Cross-origin requests are not permitted" },
        { status: 403 }
      );
    }

    if (!isExempt && MUTATING_METHODS.has(req.method) && !isAllowedRequestOrigin(req)) {
      return NextResponse.json(
        { error: "Forbidden cross-site request (CSRF check failed)" },
        { status: 403 }
      );
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
