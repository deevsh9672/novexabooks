"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  ChevronDown,
  KeyRound,
  Lock,
  PlayCircle,
  Shield,
  Sparkles,
  Star,
  X,
  Zap,
} from "lucide-react";
import { useThemeLang } from "./providers/ThemeLangProvider";
import { dictionary } from "@/lib/i18n";
import { getGstBreakdown, formatInr } from "@/lib/pricing";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { CheckoutForm } from "./CheckoutModal";
import { AccessLoginCard } from "./AccessLoginCard";
import { InlineBookPreview } from "./InlineBookPreview";
import {
  VideoPreviewSection,
  type VideoPlaybackDescriptor,
} from "./VideoPreviewSection";
import { brandConfig } from "@/config/brand";

export interface PublicProduct {
  _id: string;
  type: "ebook" | "video" | "course";
  title: string;
  titleHi?: string;
  slug: string;
  subtitle?: string;
  subtitleHi?: string;
  description: string;
  descriptionHi?: string;
  coverImage: string;
  price: number;
  compareAtPrice?: number;
  totalPages: number;
}

export interface PublicReview {
  _id: string;
  name: string;
  city?: string;
  rating: number;
  text: string;
}

export interface PublicSettings {
  brandName: string;
  announcementBar?: string;
  announcementBarHi?: string;
  heroTitle: string;
  heroTitleHi?: string;
  heroSubtitle: string;
  heroSubtitleHi?: string;
  showShop?: boolean;
  enableStartWorkingModule?: boolean;
  socialLinks?: {
    instagram?: string;
    youtube?: string;
    twitter?: string;
    linkedin?: string;
  };
}

export interface ReferralAttribution {
  creatorSlug: string;
  creatorName?: string;
  creatorEligible: boolean;
  sourcePlatform: "instagram" | "facebook" | "youtube" | "direct";
}

interface LandingInteractiveProps {
  settings: PublicSettings;
  product: PublicProduct;
  reviews: PublicReview[];
  previewPlayback?: VideoPlaybackDescriptor | null;
  secondaryPlayback?: VideoPlaybackDescriptor | null;
  referral?: ReferralAttribution;
}

export function LandingInteractive({
  settings,
  product,
  reviews,
  previewPlayback,
  secondaryPlayback,
  referral,
}: LandingInteractiveProps) {
  const { lang } = useThemeLang();
  const t = dictionary[lang];

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewForm, setReviewForm] = useState({
    name: "",
    city: "",
    rating: 5,
    text: "",
  });
  const [reviewStatus, setReviewStatus] = useState("");

  useEffect(() => {
    if (!referral?.creatorSlug) return;
    fetch("/api/creator/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        creatorSlug: referral.creatorSlug,
        src: referral.sourcePlatform,
      }),
    }).catch(() => {});
  }, [referral?.creatorSlug, referral?.sourcePlatform]);

  // Lightweight scroll reveal without heavy animation libraries (with fast visibility fallback)
  useEffect(() => {
    const els = document.querySelectorAll(".reveal-on-scroll");
    if (!("IntersectionObserver" in window)) {
      els.forEach((el) => el.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.01, rootMargin: "140px 0px" }
    );
    els.forEach((el) => observer.observe(el));
    const fallbackTimer = setTimeout(() => {
      els.forEach((el) => el.classList.add("is-visible"));
    }, 650);
    return () => {
      clearTimeout(fallbackTimer);
      observer.disconnect();
    };
  }, []);

  const heroTitle =
    lang === "hi" && settings.heroTitleHi
      ? settings.heroTitleHi
      : settings.heroTitle;
  const heroSubtitle =
    lang === "hi" && settings.heroSubtitleHi
      ? settings.heroSubtitleHi
      : settings.heroSubtitle;
  const productTitle =
    lang === "hi" && product.titleHi ? product.titleHi : product.title;

  const savingsPct =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(
          ((product.compareAtPrice - product.price) / product.compareAtPrice) *
            100
        )
      : 0;
  const gst = getGstBreakdown(product.price);

  const scrollToCheckout = () => {
    const el = document.getElementById("instant-checkout");
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      const nameInput = el.querySelector<HTMLInputElement>('input[name="name"]');
      if (nameInput) setTimeout(() => nameInput.focus(), 450);
    } else {
      setCheckoutOpen(true);
    }
  };

  async function submitReview(e: React.FormEvent) {
    e.preventDefault();
    setReviewStatus("Submitting...");
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product._id,
          ...reviewForm,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setReviewStatus(data.error || "Could not submit review.");
        return;
      }
      setReviewStatus(
        "Thank you! Your review has been submitted for verification."
      );
      setReviewForm({ name: "", city: "", rating: 5, text: "" });
    } catch {
      setReviewStatus("Network error.");
    }
  }

  return (
    <div className="min-h-screen flex flex-col overflow-x-hidden">
      <Navbar
        brandName={settings.brandName || brandConfig.name}
        announcement={settings.announcementBar}
        announcementHi={settings.announcementBarHi}
        showShop={settings.showShop}
        onBuyClick={scrollToCheckout}
        onLoginClick={() => setLoginOpen(true)}
      />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="relative overflow-hidden bg-obsidian-radial bg-luxury-grid pt-6 pb-12 sm:pt-14 sm:pb-20">
          <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
            {referral?.creatorSlug && (
              <div className="mb-6 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-emerald-500/35 bg-emerald-500/10 px-4 py-2.5 text-xs">
                <div className="inline-flex items-center gap-2 font-semibold text-emerald-800 dark:text-emerald-300">
                  <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span>
                    {referral.creatorEligible && referral.creatorName
                      ? `Recommended by ${referral.creatorName} (@${referral.creatorSlug})`
                      : `Creator Partner Link (@${referral.creatorSlug})`}
                    {referral.sourcePlatform !== "direct"
                      ? ` • via ${referral.sourcePlatform}`
                      : ""}
                  </span>
                </div>
                <Link
                  href="/creator-club"
                  className="font-bold text-gold-dark dark:text-gold hover:underline inline-flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Want to earn 20% commission? Join Creator Club →</span>
                </Link>
              </div>
            )}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 sm:gap-8 lg:gap-12 items-center">
              {/* Hero Book First on Mobile (order-1 on mobile, order-2 on desktop) */}
              <div className="order-1 lg:order-2 lg:col-span-5 flex flex-col items-center">
                <div className="relative p-3.5 sm:p-6 rounded-3xl border border-gold/40 bg-white/95 dark:bg-obsidian-100/90 shadow-[0_24px_80px_rgba(232,185,49,0.14)]">
                  <div className="flex items-center justify-between gap-2 mb-3 text-[10px] font-bold uppercase tracking-[0.16em] text-gold-dark dark:text-gold">
                    <span>FREE PREVIEW • 3 PAGES</span>
                    <span>{product.totalPages || 16} PAGES TOTAL</span>
                  </div>
                  <Link
                    href="/read?preview=1"
                    aria-label="Read 3 Pages Free"
                    className="relative group block"
                  >
                    <div className="hidden sm:block absolute -inset-6 bg-gold/20 blur-3xl rounded-full opacity-45 group-hover:opacity-70 transition-opacity" />
                    <div className="relative rounded-2xl overflow-hidden shadow-[0_25px_60px_rgba(0,0,0,0.45)] border border-gold/40 group-hover:scale-[1.01] transition-transform duration-300">
                      <Image
                        src={product.coverImage || "/images/book-cover.svg"}
                        alt={productTitle}
                        width={380}
                        height={532}
                        priority
                        className="w-[195px] sm:w-[310px] h-auto object-cover mx-auto"
                      />
                    </div>
                  </Link>
                  <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                    <a
                      href="#book-preview"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-gold/15 border border-gold/45 text-gold-dark dark:text-gold text-xs font-bold hover:bg-gold/25 transition-colors"
                    >
                      <BookOpen className="w-3.5 h-3.5" />
                      <span>
                        {lang === "hi"
                          ? "पहले 3 पेज मुफ्त पढ़ें ↓"
                          : "Read 3 Pages Free ↓"}
                      </span>
                    </a>
                  </div>
                </div>
              </div>

              {/* Hero Title + Payment CTA (order-2 below Book on mobile, order-1 on desktop) */}
              <div className="order-2 lg:order-1 lg:col-span-7 space-y-4 sm:space-y-5 animate-fade-up">
                <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-gold/40 bg-gold/15 text-gold-dark dark:text-gold text-[10px] sm:text-[11px] font-bold tracking-[0.14em] uppercase">
                  <Zap className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.hero.badge}</span>
                </div>

                <h1 className="font-display text-2xl sm:text-5xl lg:text-[3.6rem] font-bold leading-[1.1] tracking-tight">
                  {heroTitle}
                </h1>

                <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-300 max-w-2xl leading-relaxed">
                  {heroSubtitle}
                </p>

                <div className="flex flex-wrap gap-2 text-xs font-medium text-zinc-600 dark:text-zinc-300">
                  {[
                    lang === "hi" ? "3 पेज फ्री प्रीव्यू" : "3 Free Preview Pages",
                    lang === "hi" ? "2 HD वीडियो शामिल" : "2 HD Video Briefings",
                    lang === "hi" ? "ईमेल + पासवर्ड लॉगिन" : "Email + Password Access",
                  ].map((chip) => (
                    <span
                      key={chip}
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/80 dark:bg-obsidian-100 border border-zinc-200 dark:border-zinc-800"
                    >
                      <Check className="w-3.5 h-3.5 text-gold" />
                      {chip}
                    </span>
                  ))}
                </div>

                {/* Price + CTA cluster */}
                <div className="glass-card rounded-3xl p-5 sm:p-6 max-w-xl space-y-4 border border-gold/35 shadow-[0_20px_60px_rgba(232,185,49,0.08)]">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-widest text-gold font-bold">
                        {lang === "hi"
                          ? `बुक ₹${formatInr(gst.bookPrice)} + 18% GST (₹${formatInr(gst.gstAmount)})`
                          : `Book ₹${formatInr(gst.bookPrice)} + 18% GST (₹${formatInr(gst.gstAmount)})`}
                      </span>
                      <div className="flex items-baseline gap-3 mt-1">
                        <span className="font-display text-4xl sm:text-5xl font-bold gold-text">
                          ₹{formatInr(product.price)}
                        </span>
                        {product.compareAtPrice && (
                          <span className="text-base line-through text-zinc-500">
                            ₹{formatInr(product.compareAtPrice)}
                          </span>
                        )}
                        {savingsPct > 0 && (
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-500 dark:text-emerald-400 text-xs font-bold">
                            {t.hero.saveLabel} {savingsPct}%
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-xs text-zinc-500 dark:text-zinc-400 space-y-1 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        <BookOpen className="w-3.5 h-3.5 text-gold" />
                        <span>
                          {product.totalPages} {t.hero.pagesLabel}
                        </span>
                      </div>
                      <div className="flex items-center justify-end gap-1.5">
                        <Shield className="w-3.5 h-3.5 text-gold" />
                        <span>{t.hero.deviceLabel}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3">
                    <button
                      type="button"
                      onClick={scrollToCheckout}
                      className="flex-1 py-3.5 sm:py-4 px-4 sm:px-6 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm sm:text-base shadow-xl shadow-gold/25 hover:brightness-105 transition-all flex items-center justify-center gap-2"
                    >
                      <span>
                        {lang === "hi"
                          ? `डिटेल भरें और पे करें • ₹${formatInr(product.price)}`
                          : `Detail Bhare and Pay Kare • ₹${formatInr(product.price)}`}
                      </span>
                      <ArrowRight className="w-4 h-4 shrink-0" />
                    </button>

                    <a
                      href="/read?preview=1"
                      className="py-3.5 sm:py-4 px-4 sm:px-6 rounded-xl border border-gold/55 text-gold-dark dark:text-gold font-semibold text-sm flex items-center justify-center gap-2 hover:bg-gold/10 transition-colors"
                    >
                      <BookOpen className="w-4 h-4 shrink-0" />
                      <span>{lang === "hi" ? "3 पेज मुफ्त पढ़ें" : "Full PDF Preview"}</span>
                    </a>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    <a
                      href="#preview-video"
                      className="py-2.5 px-4 rounded-xl border border-zinc-300 dark:border-zinc-700 text-zinc-700 dark:text-zinc-200 font-medium text-xs sm:text-sm flex items-center justify-center gap-2 hover:border-gold/50 hover:text-gold transition-colors"
                    >
                      <PlayCircle className="w-4 h-4 text-gold shrink-0" />
                      <span>{lang === "hi" ? "डेमो वीडियो देखें" : "Watch Demo Video"}</span>
                    </a>

                    <Link
                      href="/creator-club"
                      data-testid="hero-creator-club-cta"
                      className="py-2.5 px-4 rounded-xl border border-emerald-500/45 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 font-bold text-xs sm:text-sm flex items-center justify-center gap-2 hover:bg-emerald-500/20 hover:border-emerald-400 transition-all shadow-sm"
                    >
                      <Sparkles className="w-4 h-4 text-emerald-500 shrink-0" />
                      <span>CREATOR CLUB – Earn 20% Commission</span>
                    </Link>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-zinc-200/70 dark:border-zinc-800/80">
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-gold shrink-0" />
                      <span>{t.hero.trustLine}</span>
                    </p>
                    <button
                      type="button"
                      onClick={() => setLoginOpen(true)}
                      data-testid="hero-member-login-btn"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-gold-dark dark:text-gold hover:underline shrink-0"
                    >
                      <KeyRound className="w-3.5 h-3.5" />
                      <span>
                        {lang === "hi"
                          ? "पहले से खरीदा है? यहाँ लॉगिन करें →"
                          : "Already Purchased? Member Login →"}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* INTERACTIVE 3-PAGE BOOK PREVIEW (Pages 1–3 Open -> Page 4–22 Locked -> Details & Pay Below) */}
        <InlineBookPreview
          productTitle={productTitle}
          priceInr={product.price}
          totalPages={product.totalPages || 22}
          onUnlockClick={scrollToCheckout}
        />

        {/* INLINE DETAILS-FIRST CHECKOUT SECTION RIGHT UNDER BOOK PREVIEW */}
        <section
          id="instant-checkout"
          className="py-12 sm:py-16 border-b border-zinc-200/70 dark:border-zinc-900 bg-obsidian-radial"
        >
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-5 space-y-5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold/15 border border-gold/35 text-[11px] font-bold tracking-[0.18em] uppercase text-gold-dark dark:text-gold">
                STEP 1: DETAILS • STEP 2: PAY ₹{formatInr(product.price)}
              </span>
              <h2 className="font-display text-3xl sm:text-4xl font-bold leading-tight">
                {lang === "hi"
                  ? `अपनी डिटेल भरें और तुरंत पूरी ${product.totalPages || 16}-पेज किताब अनलॉक करें`
                  : "Fill Your Details First, Then Pay Securely Below"}
              </h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
                {lang === "hi"
                  ? `बुक की कीमत ₹${formatInr(gst.bookPrice)} + 18% GST (₹${formatInr(gst.gstAmount)}) = कुल ₹${formatInr(product.price)}। पेमेंट होते ही बिना डाउनलोड वाला सुरक्षित रीडर और दोनों वीडियो खुल जाएंगे।`
                  : `Book ₹${formatInr(gst.bookPrice)} + 18% GST (₹${formatInr(gst.gstAmount)}) = ₹${formatInr(product.price)} total. Pay via UPI, GPay, PhonePe, or Card for instant access.`}
              </p>
              <ul className="space-y-2.5 text-sm">
                {[
                  lang === "hi"
                    ? `सभी ${product.totalPages || 16} पेज (सभी भाषाएँ) + दोनों 60s वीडियो तुरंत अनलॉक`
                    : `All ${product.totalPages || 16} Pages (All Languages) + 2 Videos Unlocked`,
                  lang === "hi"
                    ? "ईमेल मैजिक लिंक + अपना पासवर्ड सेट करने की सुविधा"
                    : "Email Magic Link + Set Your Own Login Password",
                  lang === "hi"
                    ? "3 डिवाइस तक सुरक्षित ऑनलाइन रीडर (Zero Download)"
                    : "Protected Browser Reader (Up to 3 Devices • No Download)",
                ].map((pt) => (
                  <li key={pt} className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-gold-dark dark:text-gold shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="lg:col-span-7 space-y-3">
              <CheckoutForm
                product={product}
                creatorSlug={referral?.creatorSlug}
                sourcePlatform={referral?.sourcePlatform}
              />
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => setLoginOpen(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-600 dark:text-zinc-400 hover:text-gold-dark dark:hover:text-gold transition-colors"
                >
                  <KeyRound className="w-3.5 h-3.5 text-gold" />
                  <span>
                    {lang === "hi"
                      ? "पहले ही बुक खरीद चुके हैं? ईमेल और पासवर्ड से लॉगिन करें →"
                      : "Already bought the playbook? Sign in with Email & Password →"}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* VIDEO DEMO SECTION + AGENT ONBOARDING FORM */}
        <VideoPreviewSection
          playback={previewPlayback}
          secondaryPlayback={secondaryPlayback}
        />

        {/* WHAT YOU WILL LEARN */}
        <section id="inside" className="py-16 sm:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 reveal-on-scroll">
            <div className="text-center max-w-2xl mx-auto mb-14 space-y-2">
              <p className="text-xs font-bold tracking-[0.2em] uppercase text-gold-dark dark:text-gold">
                {t.learn.eyebrow}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold">
                {t.learn.title}
              </h2>
              <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400">
                {t.learn.subtitle}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {t.learn.chapters.map((ch) => (
                <div
                  key={ch.num}
                  className="glass-card rounded-2xl p-6 hover:border-gold/50 transition-colors space-y-3"
                >
                  <span className="font-mono text-xs font-bold text-gold-dark dark:text-gold tracking-widest">
                    MODULE {ch.num}
                  </span>
                  <h3 className="font-display text-xl font-bold">{ch.title}</h3>
                  <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                    {ch.desc}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FEATURE-FLAGGED FUTURE MODULE: "Start Working" Onboarding */}
        {settings.enableStartWorkingModule && (
          <section className="py-12 border-y border-gold/25 bg-gold/5">
            <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
              <span className="text-xs font-bold tracking-[0.2em] uppercase text-gold-dark dark:text-gold">
                BUYER BONUS MODULE UNLOCKED
              </span>
              <h2 className="font-display text-3xl font-bold">
                Start Working: 30-Day Execution Action Plan
              </h2>
              <p className="text-sm text-zinc-600 dark:text-zinc-300 max-w-2xl mx-auto">
                Included inside your buyer dashboard: interactive daily
                execution milestones to launch your first high-leverage offer.
              </p>
            </div>
          </section>
        )}

        {/* AUTHOR BIO */}
        <section className="py-16 sm:py-24 border-y border-zinc-200/60 dark:border-zinc-900 bg-ivory-muted/40 dark:bg-obsidian-100/40">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 reveal-on-scroll">
            <div className="glass-card rounded-3xl p-8 sm:p-12 border border-gold/25 grid grid-cols-1 md:grid-cols-12 gap-8 items-center">
              <div className="md:col-span-4 flex flex-col items-center text-center">
                <div className="w-40 h-40 sm:w-44 sm:h-44 rounded-full bg-gold-gradient p-1 shadow-xl">
                  <div className="w-full h-full rounded-full overflow-hidden bg-obsidian-100">
                    <Image
                      src={brandConfig.author.avatar}
                      alt={brandConfig.author.name}
                      width={176}
                      height={176}
                      className="w-full h-full object-cover object-center"
                    />
                  </div>
                </div>
                <h3 className="font-display text-xl font-bold mt-4">
                  {brandConfig.author.name}
                </h3>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 mt-1">
                  {lang === "hi"
                    ? brandConfig.author.titleHi
                    : brandConfig.author.title}
                </p>
              </div>

              <div className="md:col-span-8 space-y-5">
                <span className="text-xs font-bold tracking-[0.2em] uppercase text-gold-dark dark:text-gold">
                  {t.author.eyebrow}
                </span>
                <h2 className="font-display text-2xl sm:text-3xl font-bold">
                  {t.author.title}
                </h2>
                {t.author.bio && (
                  <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-300 leading-relaxed">
                    {t.author.bio}
                  </p>
                )}
                <div className="grid grid-cols-3 gap-4 pt-3 border-t border-zinc-200 dark:border-zinc-800">
                  {t.author.stats.map((s) => (
                    <div key={s.label}>
                      <div className="font-display text-xl sm:text-2xl font-bold text-gold-dark dark:text-gold">
                        {s.value}
                      </div>
                      <div className="text-[11px] sm:text-xs text-zinc-500">
                        {s.label}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* REVIEWS / TESTIMONIALS */}
        <section id="reviews" className="py-16 sm:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 reveal-on-scroll">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-12">
              <div className="space-y-2">
                <p className="text-xs font-bold tracking-[0.2em] uppercase text-gold-dark dark:text-gold">
                  {t.reviews.eyebrow}
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold max-w-xl">
                  {t.reviews.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setReviewModalOpen(true)}
                className="self-start sm:self-auto px-4 py-2 rounded-xl border border-gold/45 text-xs font-semibold text-gold-dark dark:text-gold hover:bg-gold/10 transition-colors"
              >
                {t.reviews.writeReview}
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {reviews.map((rev) => (
                <div
                  key={rev._id}
                  className="glass-card rounded-2xl p-6 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-1 text-gold">
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star key={idx} className="w-3.5 h-3.5 fill-gold" />
                      ))}
                    </div>
                    <p className="text-sm text-zinc-700 dark:text-zinc-300 leading-relaxed">
                      &ldquo;{rev.text}&rdquo;
                    </p>
                  </div>
                  <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800/80">
                    <p className="text-sm font-bold">{rev.name}</p>
                    {rev.city && (
                      <p className="text-xs text-zinc-500">{rev.city}</p>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section
          id="faq"
          className="py-16 sm:py-24 border-t border-zinc-200/60 dark:border-zinc-900"
        >
          <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 reveal-on-scroll">
            <div className="text-center mb-12 space-y-2">
              <p className="text-xs font-bold tracking-[0.2em] uppercase text-gold-dark dark:text-gold">
                {t.faq.eyebrow}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold">
                {t.faq.title}
              </h2>
            </div>

            <div className="space-y-3">
              {t.faq.items.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div
                    key={idx}
                    className="glass-card rounded-xl overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 font-semibold text-sm sm:text-base"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`w-4 h-4 text-gold shrink-0 transition-transform ${
                          isOpen ? "rotate-180" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-5 pb-4 text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
                        {item.a}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Bottom CTA Banner */}
            <div className="mt-14 glass-card rounded-2xl p-8 text-center border border-gold/35 space-y-4">
              <h3 className="font-display text-2xl sm:text-3xl font-bold">
                Ready to Unlock All {product.totalPages || 16} Pages + 2 Videos?
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Book ₹{formatInr(gst.bookPrice)} + 18% GST (₹
                {formatInr(gst.gstAmount)}) = ₹{formatInr(product.price)} total
                with instant browser reader &amp; password login.
              </p>
              <button
                type="button"
                onClick={scrollToCheckout}
                className="inline-flex items-center gap-2 px-8 py-4 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-base shadow-xl shadow-gold/20 hover:brightness-105"
              >
                <span>{t.hero.ctaPrimary}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </section>
      </main>

      <Footer
        brandName={settings.brandName || brandConfig.name}
        socialLinks={settings.socialLinks}
      />

      {/* STICKY MOBILE BUY BAR */}
      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 glass-card border-x-0 border-b-0 px-3 py-2.5 flex items-center justify-between gap-2 shadow-[0_-8px_24px_rgba(0,0,0,0.2)]">
        <div className="min-w-0">
          <p className="text-[10px] sm:text-[11px] text-zinc-600 dark:text-zinc-300 truncate">
            Book ₹{formatInr(gst.bookPrice)} + 18% GST (₹{formatInr(gst.gstAmount)})
          </p>
          <p className="font-display text-lg sm:text-xl font-bold text-gold-dark dark:text-gold leading-tight">
            ₹{formatInr(product.price)} Total
          </p>
        </div>
        <button
          type="button"
          onClick={scrollToCheckout}
          className="px-3 py-2.5 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-[11px] sm:text-xs whitespace-nowrap shrink-0 shadow-lg"
        >
          {lang === "hi" ? "डिटेल भरें और पे करें" : "Detail Bhare and Pay Kare"}
        </button>
      </div>

      {/* CHECKOUT MODAL */}
      {checkoutOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Unlock Instant Access Checkout"
          className="fixed inset-0 z-50 grid place-items-center p-4 sm:p-6 bg-black/75 backdrop-blur-sm overflow-y-auto"
        >
          <CheckoutForm
            product={product}
            creatorSlug={referral?.creatorSlug}
            sourcePlatform={referral?.sourcePlatform}
            isModal
            onClose={() => setCheckoutOpen(false)}
          />
        </div>
      )}

      {/* MEMBER LOGIN MODAL */}
      {loginOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Member Access Login"
          onClick={(e) => {
            if (e.target === e.currentTarget) setLoginOpen(false);
          }}
          className="fixed inset-0 z-50 grid place-items-center p-4 sm:p-6 bg-black/75 backdrop-blur-sm overflow-y-auto"
        >
          <AccessLoginCard isModal onClose={() => setLoginOpen(false)} />
        </div>
      )}

      {/* REVIEW SUBMISSION MODAL */}
      {reviewModalOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center p-4 sm:p-6 bg-black/75 backdrop-blur-sm overflow-y-auto">
          <div className="relative w-full max-w-md my-auto glass-card bg-white dark:bg-obsidian-100 text-zinc-900 dark:text-ivory rounded-2xl p-5 sm:p-6 border border-gold/30 shadow-2xl">
            <button
              type="button"
              onClick={() => setReviewModalOpen(false)}
              className="absolute top-4 right-4 text-zinc-500 dark:text-zinc-400 hover:text-gold"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-display text-2xl font-bold mb-4">
              Share Your Reader Experience
            </h3>
            <form onSubmit={submitReview} className="space-y-3">
              <input
                type="text"
                required
                placeholder="Your Name"
                value={reviewForm.name}
                onChange={(e) =>
                  setReviewForm({ ...reviewForm, name: e.target.value })
                }
                className="w-full px-3 py-2.5 rounded-lg bg-white dark:bg-obsidian-200 text-zinc-900 dark:text-ivory placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border border-zinc-300 dark:border-zinc-700 text-sm focus:border-gold focus:outline-none"
              />
              <input
                type="text"
                placeholder="City (e.g. Bengaluru)"
                value={reviewForm.city}
                onChange={(e) =>
                  setReviewForm({ ...reviewForm, city: e.target.value })
                }
                className="w-full px-3 py-2.5 rounded-lg bg-white dark:bg-obsidian-200 text-zinc-900 dark:text-ivory placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border border-zinc-300 dark:border-zinc-700 text-sm focus:border-gold focus:outline-none"
              />
              <select
                value={reviewForm.rating}
                onChange={(e) =>
                  setReviewForm({
                    ...reviewForm,
                    rating: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2.5 rounded-lg bg-white dark:bg-obsidian-200 text-zinc-900 dark:text-ivory border border-zinc-300 dark:border-zinc-700 text-sm focus:border-gold focus:outline-none"
              >
                <option value={5}>5 Stars</option>
                <option value={4}>4 Stars</option>
                <option value={3}>3 Stars</option>
              </select>
              <textarea
                required
                minLength={10}
                rows={3}
                placeholder="What changed for you after reading?"
                value={reviewForm.text}
                onChange={(e) =>
                  setReviewForm({ ...reviewForm, text: e.target.value })
                }
                className="w-full px-3 py-2.5 rounded-lg bg-white dark:bg-obsidian-200 text-zinc-900 dark:text-ivory placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border border-zinc-300 dark:border-zinc-700 text-sm focus:border-gold focus:outline-none"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm"
              >
                Submit Review
              </button>
              {reviewStatus && (
                <p className="text-xs text-gold-dark dark:text-gold mt-2 font-medium">{reviewStatus}</p>
              )}
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
