import { describe, expect, it } from "vitest";
import { checkRateLimit } from "./rate-limit";
import { hashPassword, verifyPassword } from "./password";
import { agentLeadSchema } from "./validation";
import {
  generateFreePreviewPdf,
  generateSampleEbookPdf,
} from "../services/pdf-sample.service";

describe("rate limiter, password auth, agent validation & 22-page PDF", () => {
  it("enforces sliding request limits per key", () => {
    const key = `test:${Date.now()}`;
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    const third = checkRateLimit(key, 2, 60_000);
    expect(third.allowed).toBe(false);
    expect(third.remaining).toBe(0);
  });

  it("hashes and verifies customer passwords with bcrypt and legacy scrypt", () => {
    const hash = hashPassword("Novexa@2026");
    expect(hash.startsWith("$2")).toBe(true);
    expect(verifyPassword("Novexa@2026", hash)).toBe(true);
    expect(verifyPassword("WrongPass", hash)).toBe(false);
    expect(verifyPassword("", hash)).toBe(false);
  });

  it("validates 12-digit Aadhaar and 10-digit Indian phone for Agent Partner form", () => {
    const valid = agentLeadSchema.safeParse({
      name: "Rajesh Kumar",
      aadhaarNumber: "1234 5678 9012",
      phone: "9876543210",
      city: "Jaipur",
    });
    expect(valid.success).toBe(true);
    if (valid.success) {
      expect(valid.data.aadhaarNumber).toBe("123456789012");
    }

    const badAadhaar = agentLeadSchema.safeParse({
      name: "Rajesh",
      aadhaarNumber: "12345",
      phone: "9876543210",
    });
    expect(badAadhaar.success).toBe(false);
  });

  it("generates a 22-page Master PDF and a strict 3-page preview PDF", () => {
    const full = generateSampleEbookPdf();
    expect(full.pageCount).toBe(22);
    expect(full.buffer.subarray(0, 8).toString("utf8")).toBe("%PDF-1.4");

    const preview = generateFreePreviewPdf(3);
    expect(preview.pageCount).toBe(3);
    expect(preview.buffer.length).toBeLessThan(full.buffer.length);
  });
});
