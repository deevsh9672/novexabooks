"use client";

import React from "react";
import Link from "next/link";
import { BookOpen, Globe, Moon, Sun, ArrowUpRight } from "lucide-react";
import { useThemeLang } from "./providers/ThemeLangProvider";
import { dictionary } from "@/lib/i18n";

interface NavbarProps {
  brandName: string;
  announcement?: string;
  announcementHi?: string;
  showShop?: boolean;
  onBuyClick?: () => void;
}

export function Navbar({
  brandName,
  announcement,
  announcementHi,
  showShop = false,
  onBuyClick,
}: NavbarProps) {
  const { theme, toggleTheme, lang, toggleLang } = useThemeLang();
  const t = dictionary[lang].nav;
  const barText = lang === "hi" && announcementHi ? announcementHi : announcement;

  return (
    <header className="sticky top-0 z-40 w-full">
      {barText && (
        <div className="bg-gold-gradient text-obsidian-900 text-xs sm:text-sm font-semibold py-2 px-4 text-center tracking-wide">
          {barText}
        </div>
      )}

      <nav className="glass-card border-x-0 border-t-0">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <Link
            href="/"
            className="flex items-center gap-2.5 group focus:outline-none"
          >
            <span className="w-8 h-8 rounded-lg bg-gold-gradient flex items-center justify-center text-obsidian-900 font-display font-bold text-lg shadow-sm">
              {brandName.slice(0, 1)}
            </span>
            <span className="font-display text-lg sm:text-xl font-bold tracking-[0.14em] uppercase">
              {brandName}
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-7 text-sm font-medium text-zinc-600 dark:text-zinc-300">
            <a
              href="/#inside"
              className="hover:text-gold transition-colors"
            >
              {t.inside}
            </a>
            <a
              href="/#reviews"
              className="hover:text-gold transition-colors"
            >
              {t.reviews}
            </a>
            <a
              href="/#faq"
              className="hover:text-gold transition-colors"
            >
              {t.faq}
            </a>
            {showShop && (
              <Link
                href="/shop"
                className="hover:text-gold transition-colors"
              >
                {t.shop}
              </Link>
            )}
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={toggleLang}
              aria-label="Toggle Language"
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-semibold border border-zinc-300/60 dark:border-gold/25 hover:border-gold transition-colors"
            >
              <Globe className="w-3.5 h-3.5 text-gold" />
              <span>{lang === "en" ? "EN | हिं" : "हिं | EN"}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle Color Theme"
              className="p-2 rounded-lg border border-zinc-300/60 dark:border-gold/25 hover:border-gold transition-colors"
            >
              {theme === "dark" ? (
                <Sun className="w-4 h-4 text-gold" />
              ) : (
                <Moon className="w-4 h-4 text-zinc-800" />
              )}
            </button>

            <Link
              href="/access"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-zinc-300/70 dark:border-zinc-700 hover:border-gold transition-colors"
            >
              <BookOpen className="w-3.5 h-3.5 text-gold" />
              <span>{t.accessBook}</span>
            </Link>

            {onBuyClick ? (
              <button
                type="button"
                onClick={onBuyClick}
                className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-lg bg-gold-gradient text-obsidian-900 font-bold text-xs sm:text-sm shadow-lg shadow-gold/15 hover:brightness-105 transition-all"
              >
                <span>{t.buyNow}</span>
                <ArrowUpRight className="w-4 h-4" />
              </button>
            ) : (
              <Link
                href="/checkout"
                className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-lg bg-gold-gradient text-obsidian-900 font-bold text-xs sm:text-sm shadow-lg shadow-gold/15 hover:brightness-105 transition-all"
              >
                <span>{t.buyNow}</span>
                <ArrowUpRight className="w-4 h-4" />
              </Link>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
}
