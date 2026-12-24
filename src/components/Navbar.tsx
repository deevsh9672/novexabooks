"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { KeyRound, Globe, Moon, Sun, ArrowUpRight } from "lucide-react";
import { useThemeLang } from "./providers/ThemeLangProvider";
import { dictionary } from "@/lib/i18n";

interface NavbarProps {
  brandName: string;
  announcement?: string;
  announcementHi?: string;
  showShop?: boolean;
  onBuyClick?: () => void;
  onLoginClick?: () => void;
}

export function Navbar({
  brandName,
  announcement,
  announcementHi,
  showShop = false,
  onBuyClick,
  onLoginClick,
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

      <nav className="glass-card border-x-0 border-t-0 backdrop-blur-md overflow-hidden">
        <div className="max-w-7xl mx-auto px-1.5 min-[375px]:px-2.5 sm:px-6 lg:px-8 h-14 sm:h-16 flex items-center justify-between gap-1 sm:gap-2">
          <Link
            href="/"
            className="flex items-center gap-1 shrink-0 group focus:outline-none"
          >
            <Image
              src="/images/novexabooks-logo.svg"
              alt={brandName}
              width={180}
              height={36}
              priority
              className="h-3.5 min-[375px]:h-4 sm:h-8 w-auto max-w-[52px] min-[375px]:max-w-[78px] sm:max-w-none object-contain"
            />
          </Link>

          <div className="hidden xl:flex items-center gap-6 text-sm font-medium text-zinc-600 dark:text-zinc-300">
            <a href="/#inside" className="hover:text-gold transition-colors">
              {t.inside}
            </a>
            <a href="/#book-preview" className="hover:text-gold transition-colors">
              {lang === "hi" ? "फ्री प्रीव्यू" : "Free Preview"}
            </a>
            <a href="/#reviews" className="hover:text-gold transition-colors">
              {t.reviews}
            </a>
            <a href="/#faq" className="hover:text-gold transition-colors">
              {t.faq}
            </a>
            {showShop && (
              <Link href="/shop" className="hover:text-gold transition-colors">
                {t.shop}
              </Link>
            )}
          </div>

          <div className="flex items-center gap-1 min-[375px]:gap-1.5 sm:gap-2.5 shrink-0">
            <button
              type="button"
              onClick={toggleLang}
              aria-label="Toggle Language"
              className="inline-flex items-center gap-1 px-1.5 min-[375px]:px-2 sm:px-2.5 py-1 min-[375px]:py-1.5 rounded-lg text-[9px] min-[375px]:text-[11px] sm:text-xs font-semibold whitespace-nowrap text-zinc-900 dark:text-zinc-100 border border-zinc-300/80 dark:border-gold/30 hover:border-gold transition-colors"
            >
              <Globe className="hidden min-[375px]:inline w-3 h-3 sm:w-3.5 sm:h-3.5 text-gold shrink-0" />
              <span>{lang === "en" ? "EN|हिं" : "हिं|EN"}</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle Color Theme"
              className="p-1 min-[375px]:p-1.5 sm:p-2 rounded-lg shrink-0 text-zinc-900 dark:text-zinc-100 border border-zinc-300/80 dark:border-gold/30 hover:border-gold transition-colors"
            >
              {theme === "dark" ? (
                <Sun className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-gold" />
              ) : (
                <Moon className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-zinc-800" />
              )}
            </button>

            {onLoginClick ? (
              <button
                type="button"
                onClick={onLoginClick}
                data-testid="navbar-login-btn"
                className="inline-flex items-center gap-1 sm:gap-1.5 px-1.5 min-[375px]:px-2 sm:px-3 py-1 min-[375px]:py-1.5 rounded-lg text-[9.5px] min-[375px]:text-[11px] sm:text-xs font-semibold whitespace-nowrap text-zinc-900 dark:text-zinc-100 border border-zinc-300/80 dark:border-zinc-700 hover:border-gold transition-colors"
              >
                <KeyRound className="hidden min-[360px]:inline w-3 h-3 sm:w-3.5 sm:h-3.5 text-gold shrink-0" />
                <span className="sm:hidden">{lang === "hi" ? "लॉगिन" : "Login"}</span>
                <span className="hidden sm:inline">
                  {lang === "hi" ? "मेम्बर लॉगिन" : "Member Login"}
                </span>
              </button>
            ) : (
              <Link
                href="/access"
                data-testid="navbar-login-link"
                className="inline-flex items-center gap-1 sm:gap-1.5 px-1.5 min-[375px]:px-2 sm:px-3 py-1 min-[375px]:py-1.5 rounded-lg text-[9.5px] min-[375px]:text-[11px] sm:text-xs font-semibold whitespace-nowrap text-zinc-900 dark:text-zinc-100 border border-zinc-300/80 dark:border-zinc-700 hover:border-gold transition-colors"
              >
                <KeyRound className="hidden min-[360px]:inline w-3 h-3 sm:w-3.5 sm:h-3.5 text-gold shrink-0" />
                <span className="sm:hidden">{lang === "hi" ? "लॉगिन" : "Login"}</span>
                <span className="hidden sm:inline">{t.accessBook}</span>
              </Link>
            )}

            {onBuyClick ? (
              <button
                type="button"
                onClick={onBuyClick}
                className="inline-flex items-center gap-1 px-2 sm:px-4 py-1.5 sm:py-2 rounded-lg bg-gold-gradient text-obsidian-900 font-bold text-[9.5px] min-[375px]:text-[10.5px] sm:text-sm tracking-tight whitespace-nowrap shadow-lg shadow-gold/15 hover:brightness-105 transition-all"
              >
                <span className="sm:hidden">
                  {lang === "hi" ? "डिटेल व पे" : "Detail & Pay"}
                </span>
                <span className="hidden sm:inline">{t.buyNow}</span>
                <ArrowUpRight className="hidden sm:inline w-4 h-4 shrink-0" />
              </button>
            ) : (
              <Link
                href="/checkout"
                className="inline-flex items-center gap-1 px-2 sm:px-4 py-1.5 sm:py-2 rounded-lg bg-gold-gradient text-obsidian-900 font-bold text-[9.5px] min-[375px]:text-[10.5px] sm:text-sm tracking-tight whitespace-nowrap shadow-lg shadow-gold/15 hover:brightness-105 transition-all"
              >
                <span className="sm:hidden">
                  {lang === "hi" ? "डिटेल व पे" : "Detail & Pay"}
                </span>
                <span className="hidden sm:inline">{t.buyNow}</span>
                <ArrowUpRight className="hidden sm:inline w-4 h-4 shrink-0" />
              </Link>
            )}
          </div>
        </div>
      </nav>
    </header>
  );
}
