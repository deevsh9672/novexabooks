"use client";

import React, { useEffect, useState } from "react";
import { BookOpen, ShieldCheck } from "lucide-react";
import { useThemeLang } from "./providers/ThemeLangProvider";
import { getGstBreakdown, formatInr } from "@/lib/pricing";
import { BookFlipReader } from "./BookFlipReader";
import {
  BOOK_PREVIEW_PAGES,
  TOTAL_BOOK_PAGES,
} from "@/lib/book-preview-pages";
import type {
  BookLangCode,
  BookPageData,
  BuiltInBookLang,
} from "@/lib/book-content-types";

interface InlineBookPreviewProps {
  productTitle: string;
  priceInr: number;
  totalPages: number;
  onUnlockClick: () => void;
}

const BUILTIN_LANGS = new Set<BuiltInBookLang>([
  "hi",
  "en",
  "hinglish",
  "mr",
  "gu",
]);

export function InlineBookPreview({
  productTitle,
  priceInr,
  totalPages,
  onUnlockClick,
}: InlineBookPreviewProps) {
  const { theme, lang } = useThemeLang();
  const [activePage, setActivePage] = useState<number>(1);
  const [bookLang, setBookLang] = useState<BookLangCode>("hi");
  const [customTouchedLang, setCustomTouchedLang] = useState(false);
  const [translatedPages, setTranslatedPages] = useState<
    Record<string, BookPageData>
  >({});
  const [translating, setTranslating] = useState(false);

  const effectiveTotalPages =
    totalPages && totalPages !== 22 ? totalPages : TOTAL_BOOK_PAGES;
  const gst = getGstBreakdown(priceInr);

  // Sync default preview language with global language switch unless reader chose a custom one
  useEffect(() => {
    if (!customTouchedLang) {
      setBookLang(lang === "en" ? "en" : "hi");
    }
  }, [lang, customTouchedLang]);

  // Fetch dynamically translated preview page (1-3) for non-built-in languages
  useEffect(() => {
    if (BUILTIN_LANGS.has(bookLang as BuiltInBookLang) || activePage > 3) return;
    const cacheKey = `${bookLang}:${activePage}`;
    if (translatedPages[cacheKey]) return;

    let cancelled = false;
    setTranslating(true);
    fetch(
      `/api/reader/pages?preview=1&lang=${encodeURIComponent(
        bookLang
      )}&page=${activePage}`
    )
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data?.pages?.[0]) return;
        setTranslatedPages((prev) => ({
          ...prev,
          [cacheKey]: data.pages[0] as BookPageData,
        }));
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setTranslating(false);
      });

    return () => {
      cancelled = true;
    };
  }, [bookLang, activePage, translatedPages]);

  const currentPageData: BookPageData | null = BUILTIN_LANGS.has(
    bookLang as BuiltInBookLang
  )
    ? (BOOK_PREVIEW_PAGES[bookLang as BuiltInBookLang] || BOOK_PREVIEW_PAGES.hi)[
        activePage - 1
      ] || null
    : translatedPages[`${bookLang}:${activePage}`] ||
      BOOK_PREVIEW_PAGES.en[activePage - 1] ||
      null;

  function handleChangeBookLang(next: BookLangCode) {
    setCustomTouchedLang(true);
    setBookLang(next);
  }

  return (
    <section
      id="book-preview"
      className="py-10 sm:py-16 border-b border-zinc-200/70 dark:border-zinc-900 bg-ivory-muted/50 dark:bg-obsidian-200/50"
    >
      <div className="max-w-4xl mx-auto px-3 sm:px-6 space-y-5 sm:space-y-6">
        <div className="text-center space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold/15 border border-gold/40 text-[10px] sm:text-[11px] font-bold tracking-[0.16em] uppercase text-gold-dark dark:text-gold">
            <BookOpen className="w-3.5 h-3.5" />
            {lang === "hi"
              ? `बुक प्रीव्यू • पहले 3 पन्ने फ्री पढ़ें (${effectiveTotalPages} पन्नों की किताब)`
              : `FREE INTERACTIVE PREVIEW • PAGES 1–3 OF ${effectiveTotalPages}`}
          </span>
          <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight">
            {lang === "hi"
              ? "अपनी भाषा चुनें और असली किताब की तरह पन्ने पलटकर पढ़ें"
              : `Read ${productTitle} in Any Language — Swipe Like a Real Book`}
          </h2>
          <p className="text-xs sm:text-sm text-zinc-700 dark:text-zinc-300 max-w-2xl mx-auto">
            {lang === "hi"
              ? `हिंदी, English, Hinglish, मराठी, ગુજરાતી या अन्य भाषा चुनें। पहले 3 पन्ने फ्री पढ़ें — पूरे ${effectiveTotalPages} पन्ने ₹${formatInr(
                  priceInr
                )} (₹${formatInr(gst.bookPrice)} + 18% GST) में अनलॉक करें।`
              : `Switch between Hindi, English, Hinglish, Marathi, Gujarati & regional languages. Swipe pages naturally or use Previous/Next buttons. Pages 1–3 free!`}
          </p>
        </div>

        <BookFlipReader
          currentPage={activePage}
          totalPages={effectiveTotalPages}
          freeLimit={3}
          isPreview
          pageData={currentPageData}
          bookLang={bookLang}
          onChangeLang={handleChangeBookLang}
          onPageChange={(p) => setActivePage(Math.max(1, Math.min(4, p)))}
          watermarkText="NOVEXABOOKS.COM • FREE PREVIEW"
          priceInr={priceInr}
          paperTheme={theme === "dark" ? "dark" : "light"}
          loadingPage={translating}
          onUnlockClick={onUnlockClick}
        />

        <p className="text-center text-[11px] text-zinc-600 dark:text-zinc-400 flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-gold shrink-0" />
          <span>
            Online Secure Flip-Book Reader (Zero Download) • Multi-Language Support
          </span>
        </p>
      </div>
    </section>
  );
}
