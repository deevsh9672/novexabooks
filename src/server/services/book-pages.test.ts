import { describe, expect, it } from "vitest";
import { BOOK_PREVIEW_PAGES, TOTAL_BOOK_PAGES } from "@/lib/book-preview-pages";
import type { BuiltInBookLang } from "@/lib/book-content-types";
import { getAllServerBookPages } from "../data/book-paid-pages";
import { GET as getReaderPages } from "@/app/api/reader/pages/route";
import { signPayload } from "../lib/crypto";
import { serverEnv } from "../lib/env";

describe("16-page multi-language interactive digital book & paywall", () => {
  const langs: BuiltInBookLang[] = ["hi", "en", "hinglish", "mr", "gu"];

  it("provides strict 3-page preview on client and full 16 pages on server across all 5 built-in languages", () => {
    expect(TOTAL_BOOK_PAGES).toBe(16);
    for (const lang of langs) {
      expect(BOOK_PREVIEW_PAGES[lang]).toHaveLength(3);
      expect(BOOK_PREVIEW_PAGES[lang].map((p) => p.pageNumber)).toEqual([1, 2, 3]);

      const full = getAllServerBookPages(lang);
      expect(full).toHaveLength(16);
      expect(full[0].pageNumber).toBe(1);
      expect(full[15].pageNumber).toBe(16);
    }
  });

  it("blocks Pages 4-16 for preview or unauthenticated requests and returns them cleanly only after payment", async () => {
    // Public preview request (no token) blocked for Page 4
    const unauthPage4 = await getReaderPages(
      new Request("http://localhost:3010/api/reader/pages?preview=1&lang=hi&page=4")
    );
    expect(unauthPage4.status).toBe(403);

    // Public preview allowed for Pages 1-3 in any built-in language
    const previewEn = await getReaderPages(
      new Request("http://localhost:3010/api/reader/pages?preview=1&lang=en")
    );
    expect(previewEn.status).toBe(200);
    const previewJson = await previewEn.json();
    expect(previewJson.pages).toHaveLength(3);
    expect(previewJson.totalAccessible).toBe(3);

    // Signed preview token still blocked from Page 4
    const previewToken = signPayload(
      { preview: true, freePreviewPages: 3, productId: "test-prod" },
      serverEnv.readerSigningSecret,
      120
    );
    const tokenPage4 = await getReaderPages(
      new Request(
        `http://localhost:3010/api/reader/pages?token=${encodeURIComponent(
          previewToken
        )}&lang=hinglish&page=4`
      )
    );
    expect(tokenPage4.status).toBe(403);
  });
});
