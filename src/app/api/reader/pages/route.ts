import { NextResponse } from "next/server";
import { verifySignedPayload } from "@/server/lib/crypto";
import { serverEnv } from "@/server/lib/env";
import { tryConnectDB } from "@/server/lib/db";
import { readDemoDb } from "@/server/lib/demo-store";
import { AccessGrant } from "@/server/models";
import {
  BOOK_LANGUAGES,
  type BookBlock,
  type BookLangCode,
  type BookPageData,
  type BuiltInBookLang,
} from "@/lib/book-content-types";
import { BOOK_PREVIEW_PAGES } from "@/lib/book-preview-pages";
import { getAllServerBookPages } from "@/server/data/book-paid-pages";

interface StreamTokenPayload {
  preview?: boolean;
  freePreviewPages?: number;
  grantId?: string;
  sessionId?: string;
  productId: string;
  [key: string]: unknown;
}

const BUILTIN_LANGS = new Set<BuiltInBookLang>([
  "hi",
  "en",
  "hinglish",
  "mr",
  "gu",
]);
const ALLOWED_LANGS = new Set<string>(BOOK_LANGUAGES.map((l) => l.code));

// In-memory LRU cache for dynamically translated regional pages
const translationCache = new Map<string, BookPageData>();

function collectTextsFromPage(page: BookPageData): string[] {
  const out: string[] = [page.runningHeader];
  for (const b of page.blocks) {
    if (b.type === "cover") {
      out.push(b.badge, b.title, b.subtitle, b.tagline, b.intro, b.goalPill);
    } else if (b.type === "chapter") {
      out.push(b.title);
    } else if (b.type === "subheading" || b.type === "paragraph") {
      out.push(b.text);
    } else if (b.type === "bullets") {
      for (const item of b.items) {
        out.push(item.lead || "", item.text);
      }
    } else if (b.type === "callout") {
      out.push(b.title || "", b.text, b.subtext || "");
    } else if (b.type === "table") {
      out.push(...b.headers);
      for (const r of b.rows) out.push(...r.cells);
    } else if (b.type === "flow") {
      out.push(b.title, ...b.steps);
    } else if (b.type === "flowCompare") {
      out.push(b.heading);
      for (const r of b.rows) {
        out.push(r.label, ...r.steps);
      }
    } else if (b.type === "summaryGrid") {
      for (const c of b.cards) out.push(c.label, c.value);
    } else if (b.type === "quotes") {
      for (const q of b.items) out.push(q.author, q.quote);
    }
  }
  return out;
}

function applyTranslatedTexts(
  page: BookPageData,
  translated: string[]
): BookPageData {
  let idx = 0;
  const nextStr = (fallback: string) => {
    const val = translated[idx++];
    return val && val.trim() ? val.trim() : fallback;
  };

  const runningHeader = nextStr(page.runningHeader);
  const blocks: BookBlock[] = page.blocks.map((b) => {
    if (b.type === "cover") {
      return {
        ...b,
        badge: nextStr(b.badge),
        title: nextStr(b.title),
        subtitle: nextStr(b.subtitle),
        tagline: nextStr(b.tagline),
        intro: nextStr(b.intro),
        goalPill: nextStr(b.goalPill),
      };
    }
    if (b.type === "chapter") {
      return { ...b, title: nextStr(b.title) };
    }
    if (b.type === "subheading" || b.type === "paragraph") {
      return { ...b, text: nextStr(b.text) };
    }
    if (b.type === "bullets") {
      return {
        ...b,
        items: b.items.map((item) => ({
          lead: nextStr(item.lead || "") || undefined,
          text: nextStr(item.text),
        })),
      };
    }
    if (b.type === "callout") {
      const nextTitle = nextStr(b.title || "");
      const nextText = nextStr(b.text);
      const nextSub = nextStr(b.subtext || "");
      return {
        ...b,
        title: b.title ? nextTitle : undefined,
        text: nextText,
        subtext: b.subtext ? nextSub : undefined,
      };
    }
    if (b.type === "table") {
      return {
        ...b,
        headers: b.headers.map((h) => nextStr(h)),
        rows: b.rows.map((r) => ({
          ...r,
          cells: r.cells.map((c) => nextStr(c)),
        })),
      };
    }
    if (b.type === "flow") {
      return {
        ...b,
        title: nextStr(b.title),
        steps: b.steps.map((s) => nextStr(s)),
      };
    }
    if (b.type === "flowCompare") {
      return {
        ...b,
        heading: nextStr(b.heading),
        rows: b.rows.map((r) => ({
          ...r,
          label: nextStr(r.label),
          steps: r.steps.map((s) => nextStr(s)),
        })),
      };
    }
    if (b.type === "summaryGrid") {
      return {
        ...b,
        cards: b.cards.map((c) => ({
          ...c,
          label: nextStr(c.label),
          value: nextStr(c.value),
        })),
      };
    }
    return {
      ...b,
      items: b.items.map((q) => ({
        author: nextStr(q.author),
        quote: nextStr(q.quote),
      })),
    };
  });

  return {
    pageNumber: page.pageNumber,
    runningHeader,
    blocks,
  };
}

async function translateSinglePage(
  sourcePage: BookPageData,
  targetLang: BookLangCode
): Promise<{ page: BookPageData; fallback: boolean }> {
  const cacheKey = `${targetLang}:${sourcePage.pageNumber}`;
  const cached = translationCache.get(cacheKey);
  if (cached) return { page: cached, fallback: false };

  const segments = collectTextsFromPage(sourcePage);
  const nonEmptyIndices: number[] = [];
  const nonEmptyTexts: string[] = [];
  segments.forEach((txt, i) => {
    if (txt.trim()) {
      nonEmptyIndices.push(i);
      nonEmptyTexts.push(txt.trim());
    }
  });

  try {
    const marker = "\n[[[NXB_SEP]]]\n";
    const joined = nonEmptyTexts.join(marker);
    const url = `https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=${encodeURIComponent(
      targetLang
    )}&dt=t&q=${encodeURIComponent(joined)}`;

    const res = await fetch(url, { signal: AbortSignal.timeout(4500) });
    if (!res.ok) throw new Error("Translation upstream unavailable");
    const json = (await res.json()) as Array<Array<[string]>>;
    const fullTranslated = (json?.[0] || []).map((chunk) => chunk?.[0] || "").join("");

    const splitParts = fullTranslated.split(/\[\[\[NXB_SEP\]\]\]/i);
    if (splitParts.length === nonEmptyTexts.length) {
      const merged = [...segments];
      nonEmptyIndices.forEach((origIdx, k) => {
        merged[origIdx] = splitParts[k]?.trim() || merged[origIdx];
      });
      const resultPage = applyTranslatedTexts(sourcePage, merged);
      if (translationCache.size > 200) {
        const firstKey = translationCache.keys().next().value;
        if (firstKey) translationCache.delete(firstKey);
      }
      translationCache.set(cacheKey, resultPage);
      return { page: resultPage, fallback: false };
    }
  } catch {
    // Graceful fallback to English page if translation endpoint unreachable
  }

  return { page: sourcePage, fallback: true };
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const token = searchParams.get("token") || "";
  const previewParam = searchParams.get("preview") === "1";
  const rawLang = (searchParams.get("lang") || "hi").toLowerCase();
  const lang: BookLangCode = ALLOWED_LANGS.has(rawLang)
    ? (rawLang as BookLangCode)
    : "hi";
  const requestedPage = Number(searchParams.get("page") || "0");

  // Mode A: Public Homepage 3-page preview (only Pages 1-3 allowed without grant)
  let isPaidSession = false;
  let freeLimit = 3;

  if (token) {
    const verified = verifySignedPayload<StreamTokenPayload>(
      token,
      serverEnv.readerSigningSecret
    );
    if (!verified) {
      return NextResponse.json(
        { error: "Expired or invalid stream token" },
        { status: 403 }
      );
    }

    if (verified.preview) {
      freeLimit = Math.min(Math.max(verified.freePreviewPages || 3, 1), 3);
    } else {
      if (!verified.grantId || !verified.sessionId) {
        return NextResponse.json({ error: "Invalid grant token" }, { status: 403 });
      }
      const conn = await tryConnectDB();
      if (!conn) {
        const db = readDemoDb();
        const grant = db.accessGrants.find((g) => g._id === verified.grantId);
        if (
          !grant ||
          grant.revoked ||
          !grant.activeSessions.some((s) => s.sessionId === verified.sessionId)
        ) {
          return NextResponse.json({ error: "Access revoked" }, { status: 403 });
        }
      } else {
        const grant = await AccessGrant.findById(verified.grantId).lean();
        if (
          !grant ||
          grant.revoked ||
          !grant.activeSessions.some((s) => s.sessionId === verified.sessionId)
        ) {
          return NextResponse.json({ error: "Access revoked" }, { status: 403 });
        }
      }
      isPaidSession = true;
    }
  } else if (!previewParam) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Strictly block Pages > freeLimit unless verified paid grant
  if (requestedPage > 0 && !isPaidSession && requestedPage > freeLimit) {
    return NextResponse.json(
      { error: "Subscription required for Pages 4–16" },
      { status: 403 }
    );
  }

  if (BUILTIN_LANGS.has(lang as BuiltInBookLang)) {
    const bLang = lang as BuiltInBookLang;
    const allForRole = isPaidSession
      ? getAllServerBookPages(bLang)
      : (BOOK_PREVIEW_PAGES[bLang] || BOOK_PREVIEW_PAGES.hi).slice(0, freeLimit);

    const pages =
      requestedPage > 0
        ? allForRole.filter((p) => p.pageNumber === requestedPage)
        : allForRole;

    return NextResponse.json(
      { lang, pages, totalAccessible: allForRole.length, translatedFallback: false },
      {
        headers: {
          "Cache-Control": "private, no-store, no-cache, must-revalidate",
          "X-Robots-Tag": "noindex",
        },
      }
    );
  }

  // Dynamically translated extra regional languages (per page requested or Page 1)
  const targetPageNum =
    requestedPage > 0 ? requestedPage : 1;
  const englishSource = (
    isPaidSession
      ? getAllServerBookPages("en")
      : BOOK_PREVIEW_PAGES.en.slice(0, freeLimit)
  ).find((p) => p.pageNumber === targetPageNum);

  if (!englishSource) {
    return NextResponse.json({ error: "Page not found" }, { status: 404 });
  }

  const { page, fallback } = await translateSinglePage(englishSource, lang);
  return NextResponse.json(
    {
      lang,
      pages: [page],
      totalAccessible: isPaidSession ? 16 : freeLimit,
      translatedFallback: fallback,
    },
    {
      headers: {
        "Cache-Control": "private, no-store, no-cache, must-revalidate",
        "X-Robots-Tag": "noindex",
      },
    }
  );
}
