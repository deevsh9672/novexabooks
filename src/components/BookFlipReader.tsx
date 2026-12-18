"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  EyeOff,
  Globe,
  Loader2,
  Lock,
  Sparkles,
} from "lucide-react";
import {
  BOOK_LANGUAGES,
  getBookUiLabels,
  type BookBlock,
  type BookLangCode,
  type BookPageData,
} from "@/lib/book-content-types";
import { formatInr } from "@/lib/pricing";

interface BookFlipReaderProps {
  currentPage: number;
  totalPages: number;
  freeLimit: number;
  isPreview: boolean;
  pageData: BookPageData | null;
  bookLang: BookLangCode;
  onChangeLang: (lang: BookLangCode) => void;
  onPageChange: (nextPage: number) => void;
  watermarkText: string;
  priceInr: number;
  zoom?: number;
  paperTheme?: "light" | "dark";
  loadingPage?: boolean;
  obscured?: boolean;
  onResumeObscured?: () => void;
  onUnlockClick?: () => void;
  checkoutHref?: string;
  showQuickLangPills?: boolean;
}

function renderInlineEmphasis(text: string) {
  return text;
}

export function BookFlipReader({
  currentPage,
  totalPages,
  freeLimit,
  isPreview,
  pageData,
  bookLang,
  onChangeLang,
  onPageChange,
  watermarkText,
  priceInr,
  zoom = 1,
  paperTheme = "light",
  loadingPage = false,
  obscured = false,
  onResumeObscured,
  onUnlockClick,
  checkoutHref = "/checkout",
  showQuickLangPills = true,
}: BookFlipReaderProps) {
  const ui = getBookUiLabels(bookLang);
  const isLocked = isPreview && currentPage > freeLimit;
  const isDarkPaper = paperTheme === "dark";

  // Swipe / touch drag state for realistic finger page-turn
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [flipAnim, setFlipAnim] = useState<"next" | "prev" | null>(null);
  const pointerStartRef = useRef<{
    x: number;
    y: number;
    pointerId: number;
    time: number;
    lockedAxis: "h" | "v" | null;
  } | null>(null);

  const prevPageRef = useRef(currentPage);
  useEffect(() => {
    if (prevPageRef.current !== currentPage) {
      setFlipAnim(currentPage > prevPageRef.current ? "next" : "prev");
      prevPageRef.current = currentPage;
      const t = setTimeout(() => setFlipAnim(null), 380);
      return () => clearTimeout(t);
    }
  }, [currentPage]);

  // Keyboard Left/Right Arrow support on desktop/tablet
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT")
      ) {
        return;
      }
      if (e.key === "ArrowRight") {
        onPageChange(Math.min(totalPages, currentPage + 1));
      } else if (e.key === "ArrowLeft") {
        onPageChange(Math.max(1, currentPage - 1));
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [currentPage, totalPages, onPageChange]);

  function handlePointerDown(e: React.PointerEvent) {
    if (!e.isPrimary) return;
    const target = e.target as HTMLElement | null;
    if (
      target &&
      target.closest("button, a, select, input, textarea, label")
    ) {
      return;
    }
    const startState = {
      x: e.clientX,
      y: e.clientY,
      pointerId: e.pointerId,
      time: Date.now(),
      lockedAxis: null as "h" | "v" | null,
    };
    pointerStartRef.current = startState;
    setDragOffsetX(0);

    const onWindowMove = (ev: PointerEvent) => {
      const start = pointerStartRef.current;
      if (!start || ev.pointerId !== start.pointerId) return;
      const dx = ev.clientX - start.x;
      const dy = ev.clientY - start.y;

      if (!start.lockedAxis) {
        if (Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy) * 1.15) {
          start.lockedAxis = "h";
        } else if (Math.abs(dy) > 12) {
          start.lockedAxis = "v";
        }
      }

      if (start.lockedAxis === "h") {
        setDragOffsetX(Math.max(-120, Math.min(120, dx)));
      }
    };

    const cleanup = () => {
      window.removeEventListener("pointermove", onWindowMove);
      window.removeEventListener("pointerup", onWindowUp);
      window.removeEventListener("pointercancel", onWindowCancel);
    };

    const onWindowUp = (ev: PointerEvent) => {
      const start = pointerStartRef.current;
      if (!start || ev.pointerId !== start.pointerId) return;
      const finalDx = ev.clientX - start.x;
      const lockedAxis = start.lockedAxis;
      const elapsed = Math.max(1, Date.now() - start.time);
      pointerStartRef.current = null;
      cleanup();

      if (
        lockedAxis === "h" ||
        (lockedAxis === null && Math.abs(finalDx) > 40)
      ) {
        const velocity = Math.abs(finalDx) / elapsed;
        if (finalDx < -40 || (finalDx < -18 && velocity > 0.25)) {
          if (currentPage < totalPages) onPageChange(currentPage + 1);
        } else if (finalDx > 40 || (finalDx > 18 && velocity > 0.25)) {
          if (currentPage > 1) onPageChange(currentPage - 1);
        }
      }
      setDragOffsetX(0);
    };

    const onWindowCancel = (ev: PointerEvent) => {
      const start = pointerStartRef.current;
      if (!start || ev.pointerId !== start.pointerId) return;
      pointerStartRef.current = null;
      cleanup();
      setDragOffsetX(0);
    };

    window.addEventListener("pointermove", onWindowMove);
    window.addEventListener("pointerup", onWindowUp);
    window.addEventListener("pointercancel", onWindowCancel);
  }

  // Clamp zoom effect safely so mobile doesn't horizontally blow out
  const fontScale = Math.max(0.85, Math.min(1.3, zoom));

  const renderBlock = (block: BookBlock, idx: number) => {
    if (block.type === "cover") {
      return (
        <div
          key={idx}
          className="rounded-2xl overflow-hidden bg-gradient-to-br from-[#0A4E63] via-[#0B2D48] to-[#081F36] text-white p-5 sm:p-8 text-center space-y-3 sm:space-y-4 border-b-4 border-[#D4AF37] shadow-lg"
        >
          <span className="inline-block px-3 sm:px-4 py-1 rounded-full bg-[#F59E0B] text-obsidian-900 font-bold text-[10px] sm:text-xs tracking-[0.14em] uppercase">
            {block.badge}
          </span>
          <h2 className="font-display text-2xl sm:text-4xl font-extrabold text-[#FBBF24] leading-tight">
            {block.title}
          </h2>
          <p className="font-display text-xl sm:text-3xl font-bold text-white">
            {block.subtitle}
          </p>
          <p className="text-xs sm:text-base font-semibold text-zinc-100">
            {block.tagline}
          </p>
          <div className="border-y border-white/20 py-2.5 px-2 text-xs sm:text-sm text-zinc-200 max-w-xl mx-auto">
            {block.intro}
          </div>
          <div className="inline-block px-4 py-2 rounded-xl border border-[#F59E0B] bg-[#0B2438]/90 text-[#FBBF24] font-bold text-xs sm:text-sm">
            {block.goalPill}
          </div>
        </div>
      );
    }

    if (block.type === "chapter") {
      return (
        <div
          key={idx}
          className={`rounded-r-xl border-l-4 border-[#0E607A] px-3.5 py-2.5 font-bold ${
            isDarkPaper
              ? "bg-obsidian-200 text-[#FBE69B]"
              : "bg-[#EEF2F6] text-[#0F2C4C]"
          }`}
          style={{ fontSize: `${Math.round(16 * fontScale)}px` }}
        >
          {block.title}
        </div>
      );
    }

    if (block.type === "subheading") {
      return (
        <h3
          key={idx}
          className={`font-bold pt-1 ${
            isDarkPaper ? "text-gold-light" : "text-[#0B2D48]"
          }`}
          style={{ fontSize: `${Math.round(15 * fontScale)}px` }}
        >
          {block.text}
        </h3>
      );
    }

    if (block.type === "paragraph") {
      return (
        <p
          key={idx}
          className={`leading-relaxed ${
            block.bold ? "font-semibold" : "font-normal"
          } ${isDarkPaper ? "text-zinc-200" : "text-zinc-800"}`}
          style={{ fontSize: `${Math.round(14 * fontScale)}px` }}
        >
          {renderInlineEmphasis(block.text)}
        </p>
      );
    }

    if (block.type === "bullets") {
      return (
        <ul
          key={idx}
          className={`space-y-2 ${isDarkPaper ? "text-zinc-200" : "text-zinc-800"}`}
          style={{ fontSize: `${Math.round(14 * fontScale)}px` }}
        >
          {block.items.map((item, bIdx) => (
            <li key={bIdx} className="flex items-start gap-2 leading-relaxed">
              <span
                className={`mt-2 w-1.5 h-1.5 rounded-full shrink-0 ${
                  isDarkPaper ? "bg-gold" : "bg-[#0E607A]"
                }`}
              />
              <span>
                {item.lead && (
                  <strong className={isDarkPaper ? "text-ivory" : "text-[#0F2C4C]"}>
                    {item.lead}{" "}
                  </strong>
                )}
                {item.text}
              </span>
            </li>
          ))}
        </ul>
      );
    }

    if (block.type === "callout") {
      const toneStyles =
        block.tone === "warm"
          ? isDarkPaper
            ? "bg-amber-950/35 border-l-4 border-amber-400 text-zinc-100"
            : "bg-[#FEF7E6] border-l-4 border-[#F59E0B] text-zinc-800"
          : block.tone === "dark"
            ? "bg-gradient-to-r from-[#0A4E63] via-[#0B2D48] to-[#081F36] border border-[#D4AF37] text-[#FBBF24] text-center font-bold"
            : block.tone === "teal"
              ? isDarkPaper
                ? "bg-cyan-950/40 border-l-4 border-cyan-400 text-zinc-100"
                : "bg-[#EAF6F8] border-l-4 border-[#0E607A] text-[#0B2D48]"
              : isDarkPaper
                ? "bg-obsidian-200 border-l-4 border-gold text-zinc-100"
                : "bg-[#EFF3F8] border-l-4 border-[#0F2C4C] text-[#0F2C4C]";

      return (
        <div
          key={idx}
          className={`rounded-r-xl rounded-l-sm p-3.5 sm:p-4 space-y-1.5 whitespace-pre-line ${toneStyles}`}
          style={{ fontSize: `${Math.round(13.5 * fontScale)}px` }}
        >
          {block.title && <p className="font-bold">{block.title}</p>}
          <p className={block.tone === "cool" ? "font-semibold" : "leading-relaxed"}>
            {block.text}
          </p>
          {block.subtext && (
            <p className="text-xs sm:text-sm opacity-90 pt-1">{block.subtext}</p>
          )}
        </div>
      );
    }

    if (block.type === "table") {
      return (
        <div
          key={idx}
          className="overflow-x-auto rounded-xl border border-[#0F2C4C]/25 dark:border-gold/25"
        >
          <table
            className="w-full text-left border-collapse"
            style={{ fontSize: `${Math.round(12.5 * fontScale)}px` }}
          >
            <thead>
              <tr className="bg-[#0F2C4C] text-white">
                {block.headers.map((h, hIdx) => (
                  <th key={hIdx} className="px-3 py-2 font-bold">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((r, rIdx) => (
                <tr
                  key={rIdx}
                  className={
                    r.highlight
                      ? isDarkPaper
                        ? "bg-gold/15 font-bold text-gold-light border-t border-gold/40"
                        : "bg-[#DFECF7] font-bold text-[#0F2C4C] border-t border-[#0F2C4C]"
                      : isDarkPaper
                        ? rIdx % 2 === 0
                          ? "bg-obsidian-200/70 text-zinc-200"
                          : "bg-obsidian-100 text-zinc-200"
                        : rIdx % 2 === 0
                          ? "bg-white text-zinc-800"
                          : "bg-[#F6F9FC] text-zinc-800"
                  }
                >
                  {r.cells.map((cell, cIdx) => (
                    <td
                      key={cIdx}
                      className="px-3 py-2 border-t border-zinc-200/70 dark:border-zinc-800"
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }

    if (block.type === "flow") {
      const boxBg =
        block.tone === "teal" ? "bg-[#0E607A] text-white" : "bg-[#0F2C4C] text-white";
      return (
        <div
          key={idx}
          className={`rounded-2xl p-4 sm:p-5 border flex flex-col items-center gap-1.5 ${
            isDarkPaper
              ? "bg-obsidian-200 border-zinc-800"
              : "bg-[#F5F7FA] border-zinc-200"
          }`}
        >
          {block.steps.map((step, sIdx) => (
            <React.Fragment key={sIdx}>
              <div
                className={`px-4 py-1.5 rounded-lg font-bold text-xs sm:text-sm text-center shadow-sm ${boxBg}`}
              >
                {step}
              </div>
              {sIdx < block.steps.length - 1 && (
                <span className="text-amber-500 font-bold text-sm leading-none">
                  ↓
                </span>
              )}
            </React.Fragment>
          ))}
        </div>
      );
    }

    if (block.type === "flowCompare") {
      return (
        <div
          key={idx}
          className={`rounded-xl p-4 border-l-4 border-[#0E607A] space-y-2.5 ${
            isDarkPaper
              ? "bg-cyan-950/35 text-zinc-100"
              : "bg-[#EAF6F8] text-[#0B2D48]"
          }`}
        >
          <p className="font-bold text-sm">{block.heading}</p>
          {block.rows.map((row, rIdx) => (
            <div key={rIdx} className="space-y-1">
              <p className="text-xs font-semibold opacity-90">{row.label}</p>
              <div className="flex flex-wrap items-center gap-1.5">
                {row.steps.map((step, sIdx) => (
                  <React.Fragment key={sIdx}>
                    <span
                      className={`px-2.5 py-1 rounded text-[11px] font-bold text-white ${
                        row.tone === "teal" ? "bg-[#0E607A]" : "bg-[#0F2C4C]"
                      }`}
                    >
                      {step}
                    </span>
                    {sIdx < row.steps.length - 1 && (
                      <span className="font-bold text-xs">→</span>
                    )}
                  </React.Fragment>
                ))}
              </div>
            </div>
          ))}
        </div>
      );
    }

    if (block.type === "summaryGrid") {
      return (
        <div key={idx} className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {block.cards.map((card, cIdx) => (
            <div
              key={cIdx}
              className={`rounded-xl p-3 text-center border ${
                card.featured
                  ? "bg-[#0F2C4C] text-[#FBBF24] border-[#F59E0B]"
                  : isDarkPaper
                    ? "bg-obsidian-200 border-zinc-700 text-zinc-100"
                    : "bg-[#F4F7FA] border-[#0F2C4C]/30 text-[#0F2C4C]"
              }`}
            >
              <p className="text-[11px] opacity-85">{card.label}</p>
              <p className="font-display text-base sm:text-lg font-bold mt-0.5">
                {card.value}
              </p>
            </div>
          ))}
        </div>
      );
    }

    return (
      <div key={idx} className="space-y-2.5">
        {block.items.map((item, qIdx) => (
          <div
            key={qIdx}
            className={`rounded-xl p-3.5 border ${
              isDarkPaper
                ? "bg-obsidian-200 border-zinc-800 text-zinc-200"
                : "bg-[#FAFBFD] border-zinc-200 text-zinc-800"
            }`}
            style={{ fontSize: `${Math.round(13.5 * fontScale)}px` }}
          >
            <p className={`font-bold ${isDarkPaper ? "text-gold" : "text-[#0F2C4C]"}`}>
              {item.author}
            </p>
            <p className="mt-1 italic leading-relaxed">{item.quote}</p>
          </div>
        ))}
      </div>
    );
  };

  const dragRotate = (dragOffsetX / 120) * 8;
  const pageTiltStyle =
    dragOffsetX !== 0
      ? {
          transform: `perspective(1400px) translateX(${
            dragOffsetX * 0.28
          }px) rotateY(${dragRotate}deg)`,
          transition: "none",
        }
      : undefined;

  return (
    <div className="w-full max-w-4xl mx-auto space-y-3.5 select-none">
      {/* Language Bar (Prominent, Fast 1-Click Switching) */}
      <div
        className={`rounded-2xl border p-2.5 sm:p-3 flex flex-wrap items-center justify-between gap-2 ${
          isDarkPaper
            ? "bg-obsidian-100/95 border-gold/25 text-ivory"
            : "bg-white border-gold/35 text-obsidian-900 shadow-sm"
        }`}
      >
        <div className="flex items-center gap-1.5 text-xs font-bold">
          <Globe className="w-4 h-4 text-gold shrink-0" />
          <span>{ui.languageLabel}:</span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 flex-1 justify-end">
          {showQuickLangPills &&
            BOOK_LANGUAGES.slice(0, 5).map((opt) => (
              <button
                key={opt.code}
                type="button"
                onClick={() => onChangeLang(opt.code)}
                className={`px-2.5 py-1 rounded-full text-[11px] font-bold transition-all whitespace-nowrap ${
                  bookLang === opt.code
                    ? "bg-gold-gradient text-obsidian-900 shadow-sm"
                    : isDarkPaper
                      ? "bg-obsidian-200 text-zinc-300 border border-zinc-700 hover:border-gold"
                      : "bg-zinc-100 text-zinc-700 border border-zinc-200 hover:border-gold"
                }`}
              >
                {opt.nativeLabel.split(" ")[0]}
              </button>
            ))}

          <select
            aria-label="Choose any book language"
            value={bookLang}
            onChange={(e) => onChangeLang(e.target.value as BookLangCode)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border focus:border-gold focus:outline-none ${
              isDarkPaper
                ? "bg-obsidian-200 border-zinc-700 text-ivory"
                : "bg-white border-zinc-300 text-obsidian-900"
            }`}
          >
            <optgroup label="Instant Built-In Editions">
              {BOOK_LANGUAGES.filter((l) => l.builtIn).map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeLabel}
                </option>
              ))}
            </optgroup>
            <optgroup label="More Regional Languages">
              {BOOK_LANGUAGES.filter((l) => !l.builtIn).map((l) => (
                <option key={l.code} value={l.code}>
                  {l.nativeLabel}
                </option>
              ))}
            </optgroup>
          </select>
        </div>
      </div>

      {/* Book Spread Stage with Side Previous / Next Arrows */}
      <div className="relative flex items-center justify-center gap-1 sm:gap-3">
        {/* LEFT SIDE PREVIOUS PAGE BUTTON */}
        <button
          type="button"
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage <= 1}
          aria-label={ui.previous}
          title={ui.previous}
          className={`shrink-0 z-20 flex items-center justify-center w-8 h-11 sm:w-11 sm:h-14 rounded-xl border shadow-lg transition-all disabled:opacity-25 ${
            isDarkPaper
              ? "bg-obsidian-100/95 border-gold/35 text-gold hover:bg-gold hover:text-obsidian-900"
              : "bg-white/95 border-gold/45 text-[#0F2C4C] hover:bg-gold hover:text-obsidian-900"
          }`}
        >
          <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>

        {/* REAL BOOK PAGE SHEET (Touch + Pointer Swipe + 3D Flip + Spine Shadow + Watermark) */}
        <div
          onPointerDown={handlePointerDown}
          onDragStart={(e) => e.preventDefault()}
          style={pageTiltStyle}
          className={`touch-pan-y cursor-grab active:cursor-grabbing relative flex-1 min-w-0 rounded-2xl border shadow-[0_24px_70px_rgba(0,0,0,0.28)] overflow-hidden transition-transform duration-200 ${
            flipAnim === "next"
              ? "animate-book-flip-next"
              : flipAnim === "prev"
                ? "animate-book-flip-prev"
                : ""
          } ${
            isDarkPaper
              ? "bg-[#11121A] border-gold/30 text-ivory"
              : "bg-[#FCFBF8] border-gold/40 text-zinc-900"
          }`}
        >
          {/* Realistic left spine shadow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-4 sm:w-6 bg-gradient-to-r from-black/15 via-black/5 to-transparent z-10"
          />
          {/* Subtle page edge thickness on right */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-2 bg-gradient-to-l from-black/10 to-transparent z-10"
          />

          {/* Interactive left/right tap edge zones inside page corners (subtle) */}
          <button
            type="button"
            aria-label="Turn previous page corner"
            onClick={() => currentPage > 1 && onPageChange(currentPage - 1)}
            disabled={currentPage <= 1}
            className="hidden sm:block absolute inset-y-0 left-0 w-10 z-10 cursor-w-resize opacity-0"
          />
          <button
            type="button"
            aria-label="Turn next page corner"
            onClick={() =>
              currentPage < totalPages && onPageChange(currentPage + 1)
            }
            disabled={currentPage >= totalPages}
            className="hidden sm:block absolute inset-y-0 right-0 w-10 z-10 cursor-e-resize opacity-0"
          />

          {/* Diagonal Repeating Watermark Overlay */}
          {!isLocked && watermarkText && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 z-10 overflow-hidden opacity-[0.065] flex flex-col justify-around"
            >
              {[0, 1, 2, 3].map((row) => (
                <div
                  key={row}
                  className="-rotate-12 whitespace-nowrap text-xs sm:text-sm font-mono font-bold tracking-widest text-center"
                >
                  {watermarkText} &nbsp;&nbsp;•&nbsp;&nbsp; {watermarkText}
                </div>
              ))}
            </div>
          )}

          {/* Anti-Screenshot / Tab-Blur Blackout Shield */}
          {obscured && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center p-6 text-center bg-obsidian text-ivory">
              <EyeOff className="w-8 h-8 text-gold mb-2" />
              <p className="font-display text-xl font-bold">
                Screenshot &amp; Capture Blocked
              </p>
              <p className="text-xs text-zinc-400 mt-1 max-w-xs">
                Screen hidden automatically on screenshot shortcut or focus loss.
              </p>
              {onResumeObscured && (
                <button
                  type="button"
                  onClick={onResumeObscured}
                  className="mt-4 px-4 py-2 rounded-lg bg-gold text-obsidian-900 font-bold text-xs"
                >
                  Resume Reading
                </button>
              )}
            </div>
          )}

          {/* Page Content Area */}
          {isLocked ? (
            <div className="relative z-20 p-6 sm:p-12 text-center space-y-5 min-h-[380px] flex flex-col items-center justify-center">
              <div className="w-14 h-14 rounded-2xl bg-gold/15 border border-gold/40 flex items-center justify-center mx-auto">
                <Lock className="w-7 h-7 text-gold" />
              </div>
              <span className="text-xs font-bold tracking-[0.2em] uppercase text-gold block">
                PAGES {freeLimit + 1}–{totalPages} LOCKED
              </span>
              <h3 className="font-display text-2xl sm:text-3xl font-bold">
                {bookLang === "hi"
                  ? `पूरी ${totalPages}-पेज किताब अनलॉक करें`
                  : `Unlock All ${totalPages} Pages Now`}
              </h3>
              <p
                className={`text-xs sm:text-sm max-w-md mx-auto leading-relaxed ${
                  isDarkPaper ? "text-zinc-300" : "text-zinc-600"
                }`}
              >
                {bookLang === "hi"
                  ? `पहले ${freeLimit} पन्ने फ्री प्रीव्यू में खुले हैं। पूरा ${totalPages}-पेज एडिशन, सभी भाषाएँ और 2 बोनस वीडियो अनलॉक करने के लिए भुगतान करें।`
                  : `Pages 1 to ${freeLimit} are free to read. Unlock all ${totalPages} pages in all languages plus the private video vault for ₹${formatInr(
                      priceInr
                    )} (incl. 18% GST).`}
              </p>
              <div className="flex flex-col sm:flex-row gap-3 pt-1 w-full max-w-md">
                {onUnlockClick ? (
                  <button
                    type="button"
                    onClick={onUnlockClick}
                    className="flex-1 py-3.5 px-5 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm shadow-xl shadow-gold/25 flex items-center justify-center gap-2"
                  >
                    <span>
                      {bookLang === "hi"
                        ? `डिटेल भरें और पे करें • ₹${formatInr(priceInr)}`
                        : `Detail Bhare and Pay Kare • ₹${formatInr(priceInr)}`}
                    </span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </button>
                ) : (
                  <Link
                    href={checkoutHref}
                    className="flex-1 py-3.5 px-5 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm shadow-xl shadow-gold/25 flex items-center justify-center gap-2"
                  >
                    <span>
                      {bookLang === "hi"
                        ? `डिटेल भरें और पे करें • ₹${formatInr(priceInr)}`
                        : `Detail Bhare and Pay Kare • ₹${formatInr(priceInr)}`}
                    </span>
                    <ArrowRight className="w-4 h-4 shrink-0" />
                  </Link>
                )}
              </div>
              {!onUnlockClick && (
                <Link
                  href="/access"
                  className="text-xs font-semibold text-gold hover:underline"
                >
                  Already Purchased? Sign In →
                </Link>
              )}
            </div>
          ) : (
            <div className="relative z-20 p-4 sm:p-8 pl-6 sm:pl-10 space-y-4 min-h-[420px] flex flex-col justify-between">
              {loadingPage ? (
                <div className="flex-1 flex flex-col items-center justify-center py-16 gap-3">
                  <Loader2 className="w-7 h-7 text-gold animate-spin" />
                  <p className="text-xs text-zinc-500">{ui.translating}</p>
                </div>
              ) : pageData ? (
                <>
                  <div className="space-y-3.5">
                    {pageData.blocks.map((block, idx) =>
                      renderBlock(block, idx)
                    )}
                  </div>

                  {/* Book Running Footer */}
                  <div
                    className={`mt-6 pt-3 border-t flex items-center justify-between text-[11px] ${
                      isDarkPaper
                        ? "border-zinc-800 text-zinc-400"
                        : "border-zinc-200 text-zinc-500"
                    }`}
                  >
                    <span className="truncate pr-2">
                      {pageData.runningHeader}
                    </span>
                    <span className="font-mono font-semibold shrink-0">
                      {ui.pageLabel} {currentPage} / {totalPages}
                    </span>
                  </div>
                </>
              ) : (
                <div className="flex-1 flex items-center justify-center py-16 text-xs text-zinc-500">
                  Loading page...
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT SIDE NEXT PAGE BUTTON */}
        <button
          type="button"
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          disabled={currentPage >= totalPages}
          aria-label={ui.next}
          title={ui.next}
          className={`shrink-0 z-20 flex items-center justify-center w-8 h-11 sm:w-11 sm:h-14 rounded-xl border shadow-lg transition-all disabled:opacity-25 ${
            isDarkPaper
              ? "bg-obsidian-100/95 border-gold/35 text-gold hover:bg-gold hover:text-obsidian-900"
              : "bg-white/95 border-gold/45 text-[#0F2C4C] hover:bg-gold hover:text-obsidian-900"
          }`}
        >
          <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>
      </div>

      {/* Bottom Book Navigation Bar: Previous Page + Page Jumper + Next Page */}
      <div
        className={`rounded-2xl border p-2.5 sm:px-5 sm:py-3 flex flex-wrap items-center justify-between gap-2 ${
          isDarkPaper
            ? "bg-obsidian-100 border-gold/25 text-ivory"
            : "bg-white border-gold/35 text-obsidian-900 shadow-sm"
        }`}
      >
        <button
          type="button"
          disabled={currentPage <= 1}
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          className={`px-3 sm:px-4 py-2 rounded-xl text-xs sm:text-sm font-bold flex items-center gap-1.5 border transition-colors disabled:opacity-35 ${
            isDarkPaper
              ? "border-gold/35 text-gold hover:bg-gold/15"
              : "border-zinc-300 text-[#0F2C4C] hover:border-gold hover:bg-gold/10"
          }`}
        >
          <ChevronLeft className="w-4 h-4 shrink-0" />
          <span>{ui.previous}</span>
        </button>

        <div className="flex items-center gap-2 text-xs sm:text-sm font-semibold">
          <select
            aria-label="Jump to page"
            value={currentPage}
            onChange={(e) => onPageChange(Number(e.target.value))}
            className={`px-2.5 py-1.5 rounded-lg font-mono text-xs font-bold border focus:border-gold focus:outline-none ${
              isDarkPaper
                ? "bg-obsidian-200 border-zinc-700 text-gold"
                : "bg-zinc-50 border-zinc-300 text-[#0F2C4C]"
            }`}
          >
            {Array.from({ length: totalPages }).map((_, i) => {
              const pNum = i + 1;
              const locked = isPreview && pNum > freeLimit;
              return (
                <option key={pNum} value={pNum}>
                  {ui.pageLabel} {pNum}
                  {locked ? " 🔒" : ""}
                </option>
              );
            })}
          </select>
          <span className="text-zinc-500 dark:text-zinc-400">
            / {totalPages}
          </span>
        </div>

        <button
          type="button"
          disabled={currentPage >= totalPages}
          onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
          className="px-3 sm:px-4 py-2 rounded-xl bg-gold-gradient text-obsidian-900 text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-md hover:brightness-105 disabled:opacity-35"
        >
          <span>{ui.next}</span>
          <ChevronRight className="w-4 h-4 shrink-0" />
        </button>
      </div>

      {/* Swipe Hint */}
      <p className="text-center text-[11px] text-zinc-500 dark:text-zinc-400 flex items-center justify-center gap-1.5">
        <Sparkles className="w-3.5 h-3.5 text-gold shrink-0" />
        <span>{ui.swipeHint}</span>
      </p>
    </div>
  );
}
