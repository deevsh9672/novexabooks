import type { BookPageData, BuiltInBookLang } from "@/lib/book-content-types";
import { BOOK_PREVIEW_PAGES } from "@/lib/book-preview-pages";
import { PAID_PAGES_EN, PAID_PAGES_HI } from "./book-paid-pages-hi-en";
import {
  PAID_PAGES_GU,
  PAID_PAGES_HINGLISH,
  PAID_PAGES_MR,
} from "./book-paid-pages-regional";

const PAID_BY_LANG: Record<BuiltInBookLang, BookPageData[]> = {
  hi: PAID_PAGES_HI,
  en: PAID_PAGES_EN,
  hinglish: PAID_PAGES_HINGLISH,
  mr: PAID_PAGES_MR,
  gu: PAID_PAGES_GU,
};

export function getAllServerBookPages(lang: BuiltInBookLang): BookPageData[] {
  const preview = BOOK_PREVIEW_PAGES[lang] || BOOK_PREVIEW_PAGES.hi;
  const paid = PAID_BY_LANG[lang] || PAID_BY_LANG.hi;
  return [...preview, ...paid];
}

export function getPaidServerBookPages(lang: BuiltInBookLang): BookPageData[] {
  return PAID_BY_LANG[lang] || PAID_BY_LANG.hi;
}
