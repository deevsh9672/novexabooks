import { afterEach, describe, expect, it } from "vitest";
import {
  escapeRegex,
  isAllowedRequestOrigin,
  isValidObjectId,
  safeApiError,
  validateUploadedFile,
} from "./security";
import { verifyAdminCredentials } from "../services/auth.service";
import { resolveSiteOrigin } from "./env";

describe("OWASP security utilities & hardened guards", () => {
  const origEnv = { ...process.env };

  afterEach(() => {
    process.env = { ...origEnv };
  });

  it("blocks SVG/HTML/executable uploads and enforces magic bytes", () => {
    expect(() =>
      validateUploadedFile(
        "cover",
        "xss.svg",
        "image/svg+xml",
        Buffer.from("<svg onload=alert(1)>")
      )
    ).toThrow(/JPG, PNG, or WEBP/);

    expect(() =>
      validateUploadedFile(
        "cover",
        "fake.png",
        "image/png",
        Buffer.from("<script>alert(1)</script>not-png")
      )
    ).toThrow(/signature/i);

    const validPng = Buffer.from([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d,
    ]);
    const okCover = validateUploadedFile("cover", "book.png", "image/png", validPng);
    expect(okCover.safeFilename).toMatch(/^cover-[a-f0-9-]+\.png$/);
    expect(okCover.contentType).toBe("image/png");

    expect(() =>
      validateUploadedFile("pdf", "evil.exe", "application/pdf", Buffer.from("MZ90"))
    ).toThrow(/PDF/);

    const okPdf = validateUploadedFile(
      "pdf",
      "../../etc/passwd.pdf",
      "application/pdf",
      Buffer.from("%PDF-1.4\n...")
    );
    expect(okPdf.safeFilename).toMatch(/^book-[a-f0-9-]+\.pdf$/);
  });

  it("enforces same-origin CSRF / strict CORS rules", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://novexabooks.com";
    const crossSiteReq = new Request("https://novexabooks.com/api/checkout", {
      method: "POST",
      headers: {
        host: "novexabooks.com",
        origin: "https://evil-attacker.example",
      },
    });
    expect(isAllowedRequestOrigin(crossSiteReq)).toBe(false);

    const fetchCrossSite = new Request("https://novexabooks.com/api/checkout", {
      method: "POST",
      headers: {
        host: "novexabooks.com",
        "sec-fetch-site": "cross-site",
      },
    });
    expect(isAllowedRequestOrigin(fetchCrossSite)).toBe(false);

    const sameSiteReq = new Request("https://novexabooks.com/api/checkout", {
      method: "POST",
      headers: {
        host: "novexabooks.com",
        origin: "https://www.novexabooks.com",
        "sec-fetch-site": "same-origin",
      },
    });
    expect(isAllowedRequestOrigin(sameSiteReq)).toBe(true);
  });

  it("redacts sensitive/DB internal error details in production", () => {
    (process.env as Record<string, string | undefined>).NODE_ENV = "production";
    const dbErr = new Error(
      "connect ECONNREFUSED mongodb+srv://user:pass@cluster0.mongodb.net"
    );
    expect(safeApiError(dbErr, "Service unavailable")).toBe("Service unavailable");
  });

  it("escapes regex metacharacters and validates ObjectIds", () => {
    expect(escapeRegex("9876543210.*$")).toBe("9876543210\\.\\*\\$");
    expect(isValidObjectId("675800000000000000000001")).toBe(true);
    expect(isValidObjectId("{$ne: null}")).toBe(false);
  });

  it("refuses hardcoded admin login when ADMIN_PASSCODE/HASH are unset", () => {
    delete process.env.ADMIN_PASSCODE;
    delete process.env.ADMIN_PASSWORD_HASH;
    delete process.env.ADMIN_PASSWORD_SHA256;
    expect(
      verifyAdminCredentials("admin@novexabooks.com", "SovereignAdmin!2026")
    ).toBe(false);

    process.env.ADMIN_EMAIL = ' "owner@novexabooks.com" ';
    process.env.ADMIN_PASSCODE = ' "Pass@@123" ';
    expect(verifyAdminCredentials("OWNER@novexabooks.com", "Pass@@123")).toBe(true);
    expect(verifyAdminCredentials("owner@novexabooks.com", "WrongPass")).toBe(false);
  });

  it("sets isHttps=false for HTTP LAN mobile requests even when NEXT_PUBLIC_SITE_URL is https", () => {
    process.env.NEXT_PUBLIC_SITE_URL = "https://novexabooks.com";
    const lanHttpReq = new Request("http://10.65.131.6:3010/api/admin/login", {
      method: "POST",
      headers: {
        host: "10.65.131.6:3010",
        origin: "http://10.65.131.6:3010",
      },
    });
    expect(resolveSiteOrigin(lanHttpReq).isHttps).toBe(false);

    const liveHttpsReq = new Request("http://127.0.0.1:3000/api/admin/login", {
      method: "POST",
      headers: {
        host: "novexabooks.com",
        "x-forwarded-proto": "https",
        origin: "https://novexabooks.com",
      },
    });
    expect(resolveSiteOrigin(liveHttpsReq).isHttps).toBe(true);
  });
});
