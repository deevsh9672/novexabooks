"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Lock,
  ShieldCheck,
} from "lucide-react";
import { useThemeLang } from "./providers/ThemeLangProvider";
import { getGstBreakdown, formatInr } from "@/lib/pricing";

interface InlineBookPreviewProps {
  productTitle: string;
  priceInr: number;
  totalPages: number;
  onUnlockClick: () => void;
}

const PREVIEW_PAGES = [
  {
    page: 1,
    chapter: "NOVEXABOOKS • MASTER EDITION",
    title: "THE NOVEXABOOKS PLAYBOOK",
    titleHi: "द नोवेक्साबुक्स प्लेबुक",
    bullets: [
      "Asymmetrical Income Systems, Partner Agency Leverage & Capital Compounding for Modern Builders in India.",
      "This 22-page Master Edition gives you the exact blueprint used by top Indian digital operators and certified agency partners.",
      "Pages 1 to 3 are open in this free preview. Unlock Premium for all 22 pages + Bonus Video Vault (no download, secure reader).",
    ],
    bulletsHi: [
      "भारत के मॉडर्न बिल्डर्स के लिए हाई-लेवरेज इनकम सिस्टम, पार्टनर एजेंसी नेटवर्क और कैपिटल कंपाउंडिंग।",
      "इस 22-पेज मास्टर एडिशन में टॉप डिजिटल ऑपरेटर्स और सर्टिफाइड एजेंट्स का पूरा ब्लूप्रिंट शामिल है।",
      "पेज 1 से 3 फ्री प्रीव्यू में खुले हैं। पूरे 22 पेज + वीडियो वॉल्ट अनलॉक करने के लिए नीचे पेमेंट करें।",
    ],
  },
  {
    page: 2,
    chapter: "CHAPTER 01 • THE LEVERAGE MATRIX",
    title: "Why Linear Salary Effort Never Creates Wealth",
    titleHi: "सीमित सैलरी से बड़ी संपत्ति क्यों नहीं बनती",
    bullets: [
      "Most smart professionals spend their twenties trading fixed hours instead of owning distribution, recurring commission, or digital assets.",
      "In a market of 1.4 billion people, wealth flows to operators who combine trust, repeatable systems, and compounding cash flow.",
      "Your first ₹10 Lakh comes from disciplined execution. Your first ₹1 Crore comes from productized leverage.",
    ],
    bulletsHi: [
      "ज़्यादातर प्रोफेशनल्स अपने घंटे बेचते हैं बजाय डिस्ट्रीब्यूशन, रिकरिंग कमीशन या डिजिटल एसेट्स बनाने के।",
      "140 करोड़ के बाजार में पैसा सिस्टम, भरोसे और लगातार बढ़ते कैश फ्लो से बनता है।",
      "पहला ₹10 लाख अनुशासन से और ₹1 करोड़+ स्केलेबल लेवरेज से बनता है।",
    ],
  },
  {
    page: 3,
    chapter: "CHAPTER 02 • HIGH-LEVERAGE MODELS",
    title: "The Three Pillars of Indian Cash Flow",
    titleHi: "भारतीय कैश फ्लो के 3 मुख्य स्तंभ",
    bullets: [
      "Pillar I — High-Ticket Advisory & Licensed Partner Distribution (recurring upfront + multi-year renewal trails).",
      "Pillar II — Productized Digital Playbooks & Protected Member Vaults (95% gross margin, zero inventory).",
      "Pillar III — Systematic Capital Sweep (moving 50% of monthly surplus into compounding reserves).",
    ],
    bulletsHi: [
      "स्तंभ 1 — सर्टिफाइड पार्टनर एजेंसी मॉडल (अपफ्रंट + हर साल रिन्यूअल कमीशन)।",
      "स्तंभ 2 — डिजिटल प्लेबुक और प्रोटेक्टेड वीडियो वॉल्ट (95% मार्जिन, कोई इन्वेंटरी नहीं)।",
      "स्तंभ 3 — सिस्टेमैटिक कैपिटल स्वीप (मासिक बचत का 50% कंपाउंडिंग में लगाना)।",
    ],
  },
];

export function InlineBookPreview({
  productTitle,
  priceInr,
  totalPages,
  onUnlockClick,
}: InlineBookPreviewProps) {
  const { lang } = useThemeLang();
  const [activePage, setActivePage] = useState<number>(1);
  const current = PREVIEW_PAGES.find((p) => p.page === activePage);
  const isLocked = activePage > 3;
  const gst = getGstBreakdown(priceInr);

  return (
    <section
      id="book-preview"
      className="py-10 sm:py-16 border-b border-zinc-200/70 dark:border-zinc-900 bg-ivory-muted/50 dark:bg-obsidian-200/50"
    >
      <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="text-center space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold/10 border border-gold/30 text-[11px] font-bold tracking-[0.18em] uppercase text-gold">
            <BookOpen className="w-3.5 h-3.5" />
            {lang === "hi"
              ? "बुक प्रीव्यू • पहले 3 पेज फ्री पढ़ें"
              : `FREE BOOK PREVIEW • PAGES 1–3 OF ${totalPages}`}
          </span>
          <h2 className="font-display text-2xl sm:text-4xl font-bold tracking-tight">
            {lang === "hi"
              ? "पेमेंट से पहले किताब के पहले 3 पेज पढ़ें"
              : "Read the First 3 Pages Before You Pay"}
          </h2>
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
            {lang === "hi"
              ? `पेज 1 से 3 मुफ्त खुले हैं। पेज 4 से ${totalPages} अनलॉक करने के लिए नीचे अपनी डिटेल भरें।`
              : `Pages 1–3 are open free below. Enter your details right underneath to unlock Pages 4–${totalPages}.`}
          </p>
        </div>

        {/* Page Selector Pills */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          {[1, 2, 3, 4].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setActivePage(p)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all ${
                activePage === p
                  ? "bg-gold-gradient text-obsidian-900 shadow-lg shadow-gold/25"
                  : "bg-white/80 dark:bg-obsidian-100 border border-zinc-300/80 dark:border-zinc-700/80 text-zinc-600 dark:text-zinc-300 hover:border-gold"
              }`}
            >
              {p > 3 && <Lock className="w-3 h-3" />}
              <span>
                {p <= 3
                  ? `Page ${p} (Free)`
                  : `Pages 4–${totalPages} (Locked)`}
              </span>
            </button>
          ))}
        </div>

        {/* Interactive Folio Surface */}
        <div className="relative glass-card rounded-3xl border border-gold/40 p-5 sm:p-8 shadow-[0_24px_70px_rgba(0,0,0,0.22)] select-none space-y-6">
          {!isLocked && current ? (
            <>
              <div className="flex items-center justify-between border-b border-gold/20 pb-3">
                <span className="text-[11px] font-bold tracking-[0.18em] uppercase text-gold">
                  {current.chapter}
                </span>
                <span className="text-xs font-mono text-zinc-400">
                  Page {current.page} / {totalPages}
                </span>
              </div>

              <div className="space-y-4">
                <h3 className="font-display text-2xl sm:text-3xl font-bold">
                  {lang === "hi" ? current.titleHi : current.title}
                </h3>
                <ul className="space-y-3 text-sm sm:text-base text-zinc-700 dark:text-zinc-300 leading-relaxed">
                  {(lang === "hi" ? current.bulletsHi : current.bullets).map(
                    (b, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-gold shrink-0" />
                        <span>{b}</span>
                      </li>
                    )
                  )}
                </ul>
              </div>
            </>
          ) : (
            <div className="py-6 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-gold/15 border border-gold/35 flex items-center justify-center mx-auto">
                <Lock className="w-7 h-7 text-gold" />
              </div>
              <span className="text-xs font-bold tracking-[0.2em] uppercase text-gold block">
                PAGES 4–{totalPages} LOCKED
              </span>
              <h3 className="font-display text-2xl sm:text-3xl font-bold">
                {lang === "hi"
                  ? `पूरे ${totalPages} पेज अनलॉक करने के लिए भुगतान करें`
                  : `Unlock All ${totalPages} Pages of ${productTitle}`}
              </h3>
              <p className="text-sm text-zinc-400 max-w-lg mx-auto">
                {lang === "hi"
                  ? `बुक ₹${formatInr(gst.bookPrice)} + 18% GST (₹${formatInr(gst.gstAmount)}) = ₹${formatInr(priceInr)}। पेमेंट होते ही पूरी 22-पेज PDF और दोनों वीडियो खुल जाएंगे, और ईमेल पर मैजिक लिंक जाएगा।`
                  : `Book ₹${formatInr(gst.bookPrice)} + 18% GST (₹${formatInr(gst.gstAmount)}) = ₹${formatInr(priceInr)} Total. Pay once via UPI/Card to unlock all 22 pages in-browser, set your password, and watch bonus videos.`}
              </p>
            </div>
          )}

          {/* Footer Navigation + Direct Unlock CTA */}
          <div className="pt-4 border-t border-gold/20 flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                disabled={activePage <= 1}
                onClick={() => setActivePage((p) => Math.max(1, p - 1))}
                className="px-3 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-semibold flex items-center gap-1 disabled:opacity-40 hover:border-gold"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>Prev</span>
              </button>
              <button
                type="button"
                disabled={activePage >= 4}
                onClick={() => setActivePage((p) => Math.min(4, p + 1))}
                className="px-3 py-2 rounded-xl border border-zinc-300 dark:border-zinc-700 text-xs font-semibold flex items-center gap-1 disabled:opacity-40 hover:border-gold"
              >
                <span>{activePage === 3 ? "Next (Unlock Page 4)" : "Next"}</span>
                <ChevronRight className="w-4 h-4" />
              </button>
              <Link
                href="/read?preview=1"
                className="px-3 py-2 rounded-xl border border-gold/45 text-gold text-xs font-semibold hover:bg-gold/10"
              >
                Open Full Screen Reader
              </Link>
            </div>

            <button
              type="button"
              onClick={onUnlockClick}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm shadow-xl shadow-gold/25 hover:brightness-105 flex items-center justify-center gap-2"
            >
              <span>
                {lang === "hi"
                  ? `नीचे डिटेल भरें & पे करें • ₹${formatInr(priceInr)}`
                  : `Unlock Below • ₹${formatInr(priceInr)}`}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        <p className="text-center text-[11px] text-zinc-500 flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-gold" />
          <span>
            Online Secure Reader Only (No PDF Download) • Instant Magic Link +
            Email/Password Login
          </span>
        </p>
      </div>
    </section>
  );
}
