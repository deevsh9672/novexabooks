import { describe, expect, it } from "vitest";
import { checkRateLimit } from "./rate-limit";
import { generateSampleEbookPdf } from "../services/pdf-sample.service";

describe("rate limiter & sample PDF generator", () => {
  it("enforces sliding request limits per key", () => {
    const key = `test:${Date.now()}`;
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    const third = checkRateLimit(key, 2, 60_000);
    expect(third.allowed).toBe(false);
    expect(third.remaining).toBe(0);
  });

  it("generates a valid multi-page PDF buffer", () => {
    const { buffer, pageCount } = generateSampleEbookPdf();
    expect(pageCount).toBe(8);
    const header = buffer.subarray(0, 8).toString("utf8");
    expect(header).toBe("%PDF-1.4");
    const trailer = buffer.subarray(-12).toString("utf8");
    expect(trailer).toContain("%%EOF");
  });
});
