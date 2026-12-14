"use client";

import React, { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  Lock,
  Shield,
  Star,
  X,
  Zap,
} from "lucide-react";
import { useThemeLang } from "./providers/ThemeLangProvider";
import { dictionary } from "@/lib/i18n";
import { getGstBreakdown, formatInr } from "@/lib/pricing";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { InlineBookPreview } from "./InlineBookPreview";
import {
  VideoPreviewSection,
  type VideoPlaybackDescriptor,
} from "./VideoPreviewSection";
import { brandConfig } from "@/config/brand";

const CheckoutForm = dynamic(
  () => import("./CheckoutModal").then((m) => m.CheckoutForm),
  { ssr: false }
);
const ExitIntentPopup = dynamic(
  () => import("./ExitIntentPopup").then((m) => m.ExitIntentPopup),
  { ssr: false }
);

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

interface LandingInteractiveProps {
  settings: PublicSettings;
  product: PublicProduct;
  reviews: PublicReview[];
  previewPlayback?: VideoPlaybackDescriptor | null;
  secondaryPlayback?: VideoPlaybackDescriptor | null;
}

export function LandingInteractive({
  settings,
  product,
  reviews,
  previewPlayback,
  secondaryPlayback,
}: LandingInteractiveProps) {
  const { lang } = useThemeLang();
  const t = dictionary[lang];

  const [checkoutOpen, setCheckoutOpen] = useState(false);
  const [prefillCoupon, setPrefillCoupon] = useState("");
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewForm, setReviewForm] = useState({
    name: "",
    city: "",
    rating: 5,
    text: "",
  });
  const [reviewStatus, setReviewStatus] = useState("");

  // Lightweight scroll reveal without heavy animation libraries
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
      { threshold: 0.12 }
    );
    els.forEach((el) => observer.observe(el));
    return () => observer.disconnect();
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
        onBuyClick={() => setCheckoutOpen(true)}
      />

      <main className="flex-1">
        {/* HERO SECTION */}
        <section className="relative overflow-hidden bg-obsidian-radial pt-8 pb-14 sm:pt-16 sm:pb-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
              {/* Hero Book First on Mobile (order-1 on mobile, order-2 on desktop) */}
              <div className="order-1 lg:order-2 lg:col-span-5 flex flex-col items-center">
                <Link
                  href="/read?preview=1"
                  aria-label="Read 3 Pages Free"
                  className="relative group animate-float-slow block"
                >
                  <div className="hidden sm:block absolute -inset-6 bg-gold/20 blur-3xl rounded-full opacity-50 group-hover:opacity-75 transition-opacity" />
                  <div className="relative rounded-2xl overflow-hidden shadow-[0_30px_70px_rgba(0,0,0,0.65)] border border-gold/30 transform -rotate-2 group-hover:rotate-0 transition-transform duration-500">
                    <Image
                      src={product.coverImage || "/images/book-cover.svg"}
                      alt={productTitle}
                      width={380}
                      height={532}
                      priority
                      className="w-[240px] sm:w-[330px] h-auto object-cover"
                    />
                  </div>
                </Link>
                <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
                  <Link
                    href="/read?preview=1"
                    className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gold/15 border border-gold/35 text-gold text-xs font-bold hover:bg-gold/25 transition-colors"
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    <span>
                      {lang === "hi"
                        ? "पहले 3 पेज मुफ्त पढ़ें (22 पेज कुल)"
                        : "Tap Book to Read 3 Pages Free • 22 Pages Total"}
                    </span>
                  </Link>
                </div>
              </div>

              {/* Hero Title + Payment CTA (order-2 below Book on mobile, order-1 on desktop) */}
              <div className="order-2 lg:order-1 lg:col-span-7 space-y-6 animate-fade-up">
                <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-gold/30 bg-gold/10 text-gold text-[11px] font-bold tracking-[0.18em] uppercase">
                  <Zap className="w-3.5 h-3.5" />
                  <span>{t.hero.badge}</span>
                </div>

                <h1 className="font-display text-4xl sm:text-5xl lg:text-[3.75rem] font-bold leading-[1.08] tracking-tight">
                  {heroTitle}
                </h1>

                <p className="text-base sm:text-lg text-zinc-600 dark:text-zinc-300 max-w-2xl leading-relaxed">
                  {heroSubtitle}
                </p>

                {/* Price + CTA cluster */}
                <div className="glass-card rounded-3xl p-5 sm:p-6 max-w-xl space-y-4 border border-gold/30 shadow-[0_20px_60px_rgba(212,175,55,0.08)]">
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
                          <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-bold">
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
                      onClick={() => setCheckoutOpen(true)}
                      className="flex-1 py-4 px-6 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-base shadow-xl shadow-gold/25 hover:brightness-105 transition-all flex items-center justify-center gap-2"
                    >
                      <span>
                        {lang === "hi"
                          ? `अनलॉक करें • ₹${formatInr(product.price)}`
                          : `Unlock Full Book • ₹${formatInr(product.price)}`}
                      </span>
                      <ArrowRight className="w-4 h-4" />
                    </button>

                    <a
                      href="/read?preview=1"
                      className="py-4 px-6 rounded-xl border border-gold/45 text-gold font-semibold text-sm flex items-center justify-center gap-2 hover:bg-gold/10 transition-colors"
                    >
                      <BookOpen className="w-4 h-4" />
                      <span>{lang === "hi" ? "3 पेज मुफ्त पढ़ें" : "Read 3 Pages Free"}</span>
                    </a>
                  </div>

                  <p className="text-xs text-zinc-500 dark:text-zinc-400 flex items-center gap-1.5">
                    <Lock className="w-3.5 h-3.5 text-gold shrink-0" />
                    <span>{t.hero.trustLine}</span>
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* INTERACTIVE 3-PAGE BOOK PREVIEW (Pages 1–3 Open -> Page 4–22 Locked -> Payment Below) */}
        <InlineBookPreview
          productTitle={productTitle}
          priceInr={product.price}
          totalPages={product.totalPages || 22}
          onUnlockClick={() => setCheckoutOpen(true)}
        />

        {/* VIDEO DEMO SECTION + AGENT ONBOARDING FORM */}
        <VideoPreviewSection
          playback={previewPlayback}
          secondaryPlayback={secondaryPlayback}
        />

        {/* PROBLEM / SOLUTION */}
        <section className="py-16 sm:py-24 border-y border-zinc-200/60 dark:border-zinc-900 bg-ivory-muted/40 dark:bg-obsidian-100/40">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 reveal-on-scroll">
            <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
              <p className="text-xs font-bold tracking-[0.2em] uppercase text-gold">
                {t.problemSolution.eyebrow}
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold">
                {t.problemSolution.title}
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="rounded-2xl border border-zinc-300/70 dark:border-zinc-800 bg-white/70 dark:bg-obsidian-200/70 p-6 sm:p-8 space-y-4">
                <h3 className="font-display text-2xl font-bold text-zinc-500">
                  {t.problemSolution.oldTitle}
                </h3>
                <ul className="space-y-3">
                  {t.problemSolution.oldPoints.map((pt, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3 text-sm text-zinc-600 dark:text-zinc-400"
                    >
                      <X className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-2xl glass-card border border-gold/40 p-6 sm:p-8 space-y-4 shadow-xl shadow-gold/5">
                <h3 className="font-display text-2xl font-bold gold-text">
                  {t.problemSolution.newTitle}
                </h3>
                <ul className="space-y-3">
                  {t.problemSolution.newPoints.map((pt, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-3 text-sm font-medium"
                    >
                      <Check className="w-4 h-4 text-gold shrink-0 mt-0.5" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* WHAT YOU WILL LEARN */}
        <section id="inside" className="py-16 sm:py-24">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 reveal-on-scroll">
            <div className="text-center max-w-2xl mx-auto mb-14 space-y-2">
              <p className="text-xs font-bold tracking-[0.2em] uppercase text-gold">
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
                  <span className="font-mono text-xs font-bold text-gold tracking-widest">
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
              <span className="text-xs font-bold tracking-[0.2em] uppercase text-gold">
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
                <div className="w-32 h-32 rounded-full bg-gold-gradient p-1 shadow-xl">
                  <div className="w-full h-full rounded-full bg-obsidian-100 flex items-center justify-center font-display text-4xl font-bold text-gold">
                    {brandConfig.author.name
                      .split(/\s+/)
                      .map((part) => part[0])
                      .join("")
                      .slice(0, 2)
                      .toUpperCase()}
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
                <span className="text-xs font-bold tracking-[0.2em] uppercase text-gold">
                  {t.author.eyebrow}
                </span>
                <h2 className="font-display text-2xl sm:text-3xl font-bold">
                  {t.author.title}
                </h2>
                <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-300 leading-relaxed">
                  {t.author.bio}
                </p>
                <div className="grid grid-cols-3 gap-4 pt-3 border-t border-zinc-200 dark:border-zinc-800">
                  {t.author.stats.map((s) => (
                    <div key={s.label}>
                      <div className="font-display text-xl sm:text-2xl font-bold text-gold">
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
                <p className="text-xs font-bold tracking-[0.2em] uppercase text-gold">
                  {t.reviews.eyebrow}
                </p>
                <h2 className="font-display text-3xl sm:text-4xl font-bold max-w-xl">
                  {t.reviews.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setReviewModalOpen(true)}
                className="self-start sm:self-auto px-4 py-2 rounded-xl border border-gold/35 text-xs font-semibold text-gold hover:bg-gold/10 transition-colors"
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
              <p className="text-xs font-bold tracking-[0.2em] uppercase text-gold">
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
                Ready to Build Asymmetric Leverage?
              </h3>
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Instant in-browser reading + bonus video vault for ₹
                {product.price.toLocaleString("en-IN")}.
              </p>
              <button
                type="button"
                onClick={() => setCheckoutOpen(true)}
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
      <div className="md:hidden fixed bottom-0 inset-x-0 z-30 glass-card border-x-0 border-b-0 px-4 py-3 flex items-center justify-between gap-3">
        <div>
          <p className="text-[11px] text-zinc-400 line-clamp-1">
            Book ₹{formatInr(gst.bookPrice)} + 18% GST (₹{formatInr(gst.gstAmount)})
          </p>
          <p className="font-display text-xl font-bold text-gold">
            ₹{formatInr(product.price)} Total
          </p>
        </div>
        <button
          type="button"
          onClick={() => setCheckoutOpen(true)}
          className="px-5 py-2.5 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm shadow-lg"
        >
          Pay ₹{formatInr(product.price)}
        </button>
      </div>

      {/* CHECKOUT MODAL */}
      {checkoutOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Unlock Instant Access Checkout"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm overflow-y-auto"
        >
          <CheckoutForm
            product={product}
            initialCoupon={prefillCoupon}
            isModal
            onClose={() => setCheckoutOpen(false)}
          />
        </div>
      )}

      {/* REVIEW SUBMISSION MODAL */}
      {reviewModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="relative w-full max-w-md glass-card bg-white dark:bg-obsidian-100 rounded-2xl p-6 border border-gold/30">
            <button
              type="button"
              onClick={() => setReviewModalOpen(false)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-gold"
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
                className="w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-obsidian-200 border border-zinc-300 dark:border-zinc-800 text-sm"
              />
              <input
                type="text"
                placeholder="City (e.g. Bengaluru)"
                value={reviewForm.city}
                onChange={(e) =>
                  setReviewForm({ ...reviewForm, city: e.target.value })
                }
                className="w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-obsidian-200 border border-zinc-300 dark:border-zinc-800 text-sm"
              />
              <select
                value={reviewForm.rating}
                onChange={(e) =>
                  setReviewForm({
                    ...reviewForm,
                    rating: Number(e.target.value),
                  })
                }
                className="w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-obsidian-200 border border-zinc-300 dark:border-zinc-800 text-sm"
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
                className="w-full px-3 py-2 rounded-lg bg-zinc-50 dark:bg-obsidian-200 border border-zinc-300 dark:border-zinc-800 text-sm"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm"
              >
                Submit Review
              </button>
              {reviewStatus && (
                <p className="text-xs text-gold mt-2">{reviewStatus}</p>
              )}
            </form>
          </div>
        </div>
      )}

      {/* EXIT INTENT POPUP */}
      <ExitIntentPopup
        onApplyCoupon={(code) => {
          setPrefillCoupon(code);
          setCheckoutOpen(true);
        }}
      />
    </div>
  );
}
