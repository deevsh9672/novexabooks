"use client";

import React, { useEffect } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Award,
  CheckCircle2,
  Lock,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { Navbar } from "./Navbar";
import { Footer } from "./Footer";
import { CheckoutForm, type CheckoutProductInfo } from "./CheckoutModal";
import { InlineBookPreview } from "./InlineBookPreview";
import { formatInr, getCreatorCommissionBreakdown } from "@/lib/pricing";
import { brandConfig } from "@/config/brand";

interface CreatorBookClientProps {
  product: CheckoutProductInfo & {
    subtitle?: string;
    description?: string;
    coverImage: string;
    totalPages: number;
  };
  creatorSlug: string;
  creatorName?: string;
  creatorEligible: boolean;
  sourcePlatform: "instagram" | "facebook" | "youtube" | "direct";
}

export function CreatorBookClient({
  product,
  creatorSlug,
  creatorName,
  creatorEligible,
  sourcePlatform,
}: CreatorBookClientProps) {
  const pricing = getCreatorCommissionBreakdown(product.price, true);

  useEffect(() => {
    if (!creatorSlug) return;
    fetch("/api/creator/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        creatorSlug,
        src: sourcePlatform,
      }),
    }).catch(() => {});
  }, [creatorSlug, sourcePlatform]);

  function scrollToCheckout() {
    document
      .getElementById("creator-checkout")
      ?.scrollIntoView({ behavior: "smooth" });
  }

  return (
    <div className="min-h-screen flex flex-col bg-ivory text-zinc-900 dark:bg-obsidian dark:text-ivory">
      <Navbar brandName={brandConfig.name} showShop={false} onBuyClick={scrollToCheckout} />

      <main className="flex-1">
        {/* Partner Hero */}
        <section className="relative py-8 sm:py-14 border-b border-gold/25 bg-obsidian-radial bg-luxury-grid">
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-800 dark:text-emerald-300 text-xs font-semibold">
                <Award className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>
                  {creatorEligible && creatorName
                    ? `Recommended by ${creatorName} (@${creatorSlug})`
                    : `Creator Partner Link (@${creatorSlug})`}
                  {sourcePlatform !== "direct" ? ` • via ${sourcePlatform}` : ""}
                </span>
              </div>

              <Link
                href="/creator-club"
                className="text-xs font-semibold text-gold-dark dark:text-gold hover:underline inline-flex items-center gap-1"
              >
                <Sparkles className="w-3.5 h-3.5" />
                <span>Want to earn 20% commission? Join Creator Club →</span>
              </Link>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-5 flex justify-center">
                <div className="relative w-56 sm:w-72 aspect-[3/4] rounded-2xl overflow-hidden border border-gold/40 shadow-2xl shadow-gold/15">
                  <Image
                    src={product.coverImage || "/images/book-cover.svg"}
                    alt={product.title}
                    fill
                    priority
                    className="object-cover"
                  />
                </div>
              </div>

              <div className="lg:col-span-7 space-y-5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold/15 border border-gold/35 text-[11px] font-bold tracking-[0.18em] uppercase text-gold-dark dark:text-gold">
                  NOVEXABOOKS DIGITAL EDITION • {product.totalPages} PAGES
                </span>

                <h1 className="font-display text-3xl sm:text-5xl font-bold leading-tight text-zinc-900 dark:text-ivory">
                  {product.title}
                </h1>

                {product.subtitle && (
                  <p className="text-sm sm:text-base text-zinc-700 dark:text-zinc-300">
                    {product.subtitle}
                  </p>
                )}

                <div className="rounded-2xl border border-gold/35 bg-white/95 dark:bg-obsidian-100/80 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 shadow-lg">
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
                      Instant Access Price (Incl. 18% GST)
                    </p>
                    <div className="flex items-baseline gap-2.5 mt-1">
                      <span className="font-display text-3xl sm:text-4xl font-bold text-gold-dark dark:text-gold">
                        ₹{formatInr(product.price)}
                      </span>
                      {product.compareAtPrice && (
                        <span className="text-sm line-through text-zinc-500">
                          ₹{formatInr(product.compareAtPrice)}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-zinc-600 dark:text-zinc-400 mt-1">
                      Book ₹{formatInr(pricing.bookPrice)} + 18% GST (₹
                      {formatInr(pricing.gstAmount)})
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={scrollToCheckout}
                    className="px-6 py-3.5 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm sm:text-base shadow-lg shadow-gold/25 hover:brightness-105 transition-all"
                  >
                    Buy Now • ₹{formatInr(product.price)}
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs text-zinc-800 dark:text-zinc-200">
                  <div className="flex items-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-obsidian-100/70 px-3 py-2.5">
                    <CheckCircle2 className="w-4 h-4 text-gold-dark dark:text-gold shrink-0" />
                    <span>All {product.totalPages} Pages Unlocked</span>
                  </div>
                  <div className="flex items-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-obsidian-100/70 px-3 py-2.5">
                    <Lock className="w-4 h-4 text-gold-dark dark:text-gold shrink-0" />
                    <span>Secure Non-Download Reader</span>
                  </div>
                  <div className="flex items-center gap-2 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white/90 dark:bg-obsidian-100/70 px-3 py-2.5">
                    <ShieldCheck className="w-4 h-4 text-gold-dark dark:text-gold shrink-0" />
                    <span>Instant Email Login ID</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Free 3-Page Preview */}
        <InlineBookPreview
          productTitle={product.title}
          priceInr={product.price}
          totalPages={product.totalPages || 16}
          onUnlockClick={scrollToCheckout}
        />

        {/* Attributed Checkout */}
        <section id="creator-checkout" className="py-12 sm:py-16">
          <div className="max-w-2xl mx-auto px-4 sm:px-6">
            <CheckoutForm
              product={product}
              creatorSlug={creatorSlug}
              sourcePlatform={sourcePlatform}
            />
          </div>
        </section>
      </main>

      <Footer brandName={brandConfig.name} />
    </div>
  );
}
