function normalizeHost(host: string): string {
  return host.toLowerCase().replace(/^www\./, "").replace(/:\d+$/, "");
}

function getAllowedHosts(req: Request): Set<string> {
  const allowed = new Set<string>();
  const reqHost = req.headers.get("x-forwarded-host") || req.headers.get("host");
  if (reqHost) allowed.add(normalizeHost(reqHost.split(",")[0].trim()));

  for (const candidate of [
    process.env.NEXT_PUBLIC_SITE_URL,
    process.env.NEXT_PUBLIC_BRAND_DOMAIN,
  ]) {
    if (!candidate) continue;
    try {
      const parsed = candidate.includes("://")
        ? new URL(candidate)
        : new URL(`https://${candidate}`);
      allowed.add(normalizeHost(parsed.host));
    } catch {
      // Ignore malformed env values
    }
  }
  return allowed;
}

/**
 * Edge-compatible same-origin / CSRF validator for mutating /api/* requests.
 */
export function isAllowedRequestOrigin(req: Request): boolean {
  const fetchSite = (req.headers.get("sec-fetch-site") || "").toLowerCase();
  if (fetchSite === "cross-site") {
    return false;
  }

  const origin = req.headers.get("origin");
  const referer = req.headers.get("referer");
  const allowedHosts = getAllowedHosts(req);

  if (origin) {
    if (origin === "null") return false;
    try {
      const originHost = normalizeHost(new URL(origin).host);
      return allowedHosts.has(originHost);
    } catch {
      return false;
    }
  }

  if (referer) {
    try {
      const refHost = normalizeHost(new URL(referer).host);
      return allowedHosts.has(refHost);
    } catch {
      return false;
    }
  }

  return true;
}
