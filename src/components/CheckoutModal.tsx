"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Lock,
  Share2,
  ShieldCheck,
  Tag,
  X,
  Loader2,
} from "lucide-react";
import { useThemeLang } from "./providers/ThemeLangProvider";
import { dictionary } from "@/lib/i18n";
import { getGstBreakdown, formatInr } from "@/lib/pricing";
import { brandConfig } from "@/config/brand";

declare global {
  interface Window {
    Razorpay?: new (options: {
      key: string;
      amount: number;
      currency: string;
      name: string;
      description: string;
      image?: string;
      order_id: string;
      prefill?: { name?: string; email?: string; contact?: string };
      config?: Record<string, unknown>;
      theme?: { color?: string };
      handler: (response: {
        razorpay_payment_id: string;
        razorpay_order_id: string;
        razorpay_signature: string;
      }) => void | Promise<void>;
      modal?: { ondismiss?: () => void };
    }) => {
      open: () => void;
      on: (
        event: string,
        cb: (resp: { error?: { description?: string } }) => void
      ) => void;
    };
    Cashfree?: (options: { mode: "sandbox" | "production" }) => {
      checkout: (opts: {
        paymentSessionId: string;
        redirectTarget?: "_modal" | "_self" | "_blank";
      }) => Promise<{ error?: { message?: string }; redirect?: boolean; paymentDetails?: unknown }>;
    };
  }
}

function loadRazorpayScript(attempt = 1): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") return resolve(false);
    if (window.Razorpay) return resolve(true);

    // Clean any previously stalled or failed script element before loading
    const existing = document.querySelectorAll('script[data-rzp-checkout="1"]');
    existing.forEach((el) => el.remove());

    let settled = false;
    const finish = (ok: boolean) => {
      if (settled) return;
      settled = true;
      resolve(ok);
    };

    const timer = setTimeout(async () => {
      if (window.Razorpay) return finish(true);
      if (attempt < 2) {
        const retried = await loadRazorpayScript(attempt + 1);
        finish(retried);
      } else {
        finish(false);
      }
    }, 8000);

    const script = document.createElement("script");
    script.setAttribute("data-rzp-checkout", "1");
    script.src =
      attempt === 1
        ? "https://checkout.razorpay.com/v1/checkout.js"
        : `https://checkout.razorpay.com/v1/checkout.js?retry=${Date.now()}`;
    script.async = true;
    script.onload = () => {
      clearTimeout(timer);
      finish(Boolean(window.Razorpay));
    };
    script.onerror = async () => {
      clearTimeout(timer);
      if (attempt < 2) {
        const retried = await loadRazorpayScript(attempt + 1);
        finish(retried);
      } else {
        finish(false);
      }
    };
    document.body.appendChild(script);
  });
}

export interface CheckoutProductInfo {
  _id: string;
  title: string;
  titleHi?: string;
  price: number;
  compareAtPrice?: number;
}

interface CheckoutFormProps {
  product: CheckoutProductInfo;
  initialCoupon?: string;
  creatorSlug?: string;
  sourcePlatform?: "instagram" | "facebook" | "youtube" | "direct";
  onClose?: () => void;
  isModal?: boolean;
}

function loadCashfreeScript(): Promise<boolean> {
  return new Promise((resolve) => {
    if (typeof window === "undefined") return resolve(false);
    if (window.Cashfree) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://sdk.cashfree.com/js/v3/cashfree.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function CheckoutForm({
  product,
  initialCoupon = "",
  creatorSlug,
  sourcePlatform,
  onClose,
  isModal = false,
}: CheckoutFormProps) {
  const router = useRouter();
  const { lang } = useThemeLang();
  const t = dictionary[lang].checkout;

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [couponCode, setCouponCode] = useState(initialCoupon);
  const [appliedCoupon, setAppliedCoupon] = useState<{
    code: string;
    discountAmount: number;
    finalAmount: number;
  } | null>(null);
  const [couponMsg, setCouponMsg] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [showCoupon, setShowCoupon] = useState(Boolean(initialCoupon));

  const formRef = useRef<HTMLFormElement | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [creatingLink, setCreatingLink] = useState(false);
  const [error, setError] = useState("");
  const [copiedLink, setCopiedLink] = useState(false);
  const [shareLinkOrder, setShareLinkOrder] = useState<{
    orderNumber: string;
    gatewayOrderId: string;
    paymentLinkUrl: string;
    amountInr: number;
  } | null>(null);
  const [devOrder, setDevOrder] = useState<{
    gatewayOrderId: string;
    orderNumber: string;
    amountInr: number;
  } | null>(null);

  useEffect(() => {
    if (!shareLinkOrder) return;
    let cancelled = false;
    const interval = setInterval(async () => {
      try {
        const res = await fetch(
          `/api/orders/status?orderId=${encodeURIComponent(
            shareLinkOrder.gatewayOrderId
          )}`,
          { cache: "no-store" }
        );
        if (!res.ok || cancelled) return;
        const st = await res.json();
        if (st.status === "paid" && !cancelled) {
          clearInterval(interval);
          if (onClose) onClose();
          router.push(
            `/thank-you?orderId=${encodeURIComponent(
              shareLinkOrder.gatewayOrderId
            )}`
          );
        }
      } catch {}
    }, 4000);
    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [shareLinkOrder, onClose, router]);

  const displayTitle =
    lang === "hi" && product.titleHi ? product.titleHi : product.title;
  const gst = getGstBreakdown(product.price);
  const payableAmount = appliedCoupon ? appliedCoupon.finalAmount : product.price;

  async function handleApplyCoupon() {
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    setCouponMsg("");
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: couponCode.trim().toUpperCase(),
          productId: product._id,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.valid) {
        setAppliedCoupon(null);
        setCouponMsg(data.reason || data.error || "Invalid coupon code");
      } else {
        setAppliedCoupon({
          code: data.code,
          discountAmount: data.discountAmount,
          finalAmount: data.finalAmount,
        });
        setCouponMsg(
          `Applied! You save ₹${data.discountAmount.toLocaleString("en-IN")}`
        );
      }
    } catch {
      setCouponMsg("Unable to validate coupon right now.");
    } finally {
      setCouponLoading(false);
    }
  }

  async function startCheckout(mode: "standard" | "payment_link") {
    setError("");
    if (mode === "payment_link") {
      setCreatingLink(true);
    } else {
      setSubmitting(true);
    }

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product._id,
          name,
          email,
          phone,
          couponCode: appliedCoupon?.code || undefined,
          creatorSlug: creatorSlug || undefined,
          sourcePlatform: sourcePlatform || undefined,
          checkoutMode: mode,
        }),
      });
      const rawText = await res.text();
      let data: {
        error?: string;
        isMockGateway?: boolean;
        gateway?: "razorpay" | "cashfree";
        razorpayKeyId?: string;
        gatewayOrderId: string;
        orderNumber: string;
        paymentLinkId?: string;
        paymentLinkUrl?: string;
        amountInr: number;
        amountPaise?: number;
        cashfreeEnv?: string;
        paymentSessionId: string;
        productTitle?: string;
        customer?: { name: string; email: string; phone: string };
      } | null = null;
      try {
        data = JSON.parse(rawText);
      } catch {
        data = null;
      }

      if (!res.ok || !data) {
        const rawErr = data?.error || "";
        const friendlyErr =
          !rawErr || rawErr.toLowerCase().includes("<html")
            ? "Payment gateway timed out. Please tap Pay again in a moment."
            : rawErr;
        setError(friendlyErr);
        setSubmitting(false);
        setCreatingLink(false);
        return;
      }

      if (mode === "payment_link" && data.paymentLinkUrl) {
        setShareLinkOrder({
          orderNumber: data.orderNumber,
          gatewayOrderId: data.gatewayOrderId,
          paymentLinkUrl: data.paymentLinkUrl,
          amountInr: data.amountInr,
        });
        setCreatingLink(false);
        return;
      }

      if (data.isMockGateway) {
        setDevOrder({
          gatewayOrderId: data.gatewayOrderId,
          orderNumber: data.orderNumber,
          amountInr: data.amountInr,
        });
        setSubmitting(false);
        setCreatingLink(false);
        return;
      }

      if (data.gateway === "razorpay") {
        const loadedRzp = await loadRazorpayScript();
        if (!loadedRzp || !window.Razorpay || !data.razorpayKeyId) {
          // Graceful automatic fallback: generate a Hosted Razorpay Payment Link
          // when checkout.razorpay.com script is blocked or slow on mobile networks.
          try {
            const linkRes = await fetch("/api/checkout", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                productId: product._id,
                name,
                email,
                phone,
                couponCode: appliedCoupon?.code || undefined,
                creatorSlug: creatorSlug || undefined,
                sourcePlatform: sourcePlatform || undefined,
                checkoutMode: "payment_link",
              }),
            });
            const linkData = await linkRes.json().catch(() => null);
            if (linkRes.ok && linkData?.paymentLinkUrl) {
              setShareLinkOrder({
                orderNumber: linkData.orderNumber,
                gatewayOrderId: linkData.gatewayOrderId,
                paymentLinkUrl: linkData.paymentLinkUrl,
                amountInr: linkData.amountInr,
              });
              setSubmitting(false);
              setCreatingLink(false);
              return;
            }
          } catch {}

          setError("Failed to load Razorpay payment gateway. Please retry or tap 'Share UPI & QR Link' below.");
          setSubmitting(false);
          setCreatingLink(false);
          return;
        }

        try {
          const rzp = new window.Razorpay({
            key: data.razorpayKeyId,
            amount: data.amountPaise || Math.round(data.amountInr * 100),
            currency: "INR",
            name: brandConfig.name,
            description: data.productTitle || product.title,
            image: `${window.location.origin}/images/founder-novexabooks-emblem.jpg`,
            order_id: data.gatewayOrderId,
            prefill: {
              name: data.customer?.name || name,
              email: data.customer?.email || email,
              contact: data.customer?.phone || phone,
            },
            config: {
              display: {
                blocks: {
                  upi_qr_block: {
                    name: "Pay via UPI (PhonePe, GPay, Paytm & UPI QR)",
                    instruments: [
                      {
                        method: "upi",
                        flows: ["intent", "qr"],
                      },
                    ],
                  },
                },
                sequence: ["block.upi_qr_block"],
                preferences: {
                  show_default_blocks: true,
                },
              },
            },
            theme: { color: "#D4AF37" },
            handler: async (response) => {
              try {
                const verifyRes = await fetch("/api/orders/verify-razorpay", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify(response),
                });
                if (!verifyRes.ok) {
                  const vErr = await verifyRes.json().catch(() => ({}));
                  setError(
                    vErr.error ||
                      "Payment received, awaiting server verification. Check Thank You page."
                  );
                }
              } catch {
                // /thank-you also runs server-side reconciliation against Razorpay Orders API
              } finally {
                if (onClose) onClose();
                router.push(
                  `/thank-you?orderId=${encodeURIComponent(data.gatewayOrderId)}`
                );
              }
            },
            modal: {
              ondismiss: () => {
                setSubmitting(false);
              },
            },
          });

          rzp.on("payment.failed", (failResp) => {
            setError(
              failResp?.error?.description ||
                "Payment failed or was cancelled. Please try again."
            );
            setSubmitting(false);
          });

          rzp.open();
          return;
        } catch {
          setError("Unable to open Razorpay popup on this browser. Tap 'Pay from Another Phone / Share UPI & QR Link' below.");
          setSubmitting(false);
          return;
        }
      }

      const loaded = await loadCashfreeScript();
      if (!loaded || !window.Cashfree) {
        setError("Failed to load Cashfree payment gateway. Please retry.");
        setSubmitting(false);
        return;
      }

      const cashfree = window.Cashfree({
        mode: data.cashfreeEnv === "production" ? "production" : "sandbox",
      });

      const result = await cashfree.checkout({
        paymentSessionId: data.paymentSessionId,
        redirectTarget: "_modal",
      });

      if (result.error) {
        setError(result.error.message || "Payment was cancelled or failed.");
        setSubmitting(false);
        return;
      }

      // Never grant access from client callback alone;
      // navigate to /thank-you which polls server webhook status.
      if (onClose) onClose();
      router.push(
        `/thank-you?orderId=${encodeURIComponent(data.gatewayOrderId)}`
      );
    } catch {
      setError("Connection error. Please try again.");
      setSubmitting(false);
      setCreatingLink(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    startCheckout("standard");
  }

  function handleSharePaymentLink() {
    if (formRef.current && !formRef.current.reportValidity()) {
      return;
    }
    startCheckout("payment_link");
  }

  async function triggerDevWebhook() {
    if (!devOrder) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/dev/simulate-webhook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ gatewayOrderId: devOrder.gatewayOrderId }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to simulate webhook.");
        setSubmitting(false);
        return;
      }
      if (onClose) onClose();
      router.push(
        `/thank-you?orderId=${encodeURIComponent(devOrder.gatewayOrderId)}`
      );
    } catch {
      setError("Failed to dispatch test webhook.");
      setSubmitting(false);
    }
  }

  return (
    <div
      className={
        isModal
          ? "relative w-full max-w-lg my-auto rounded-2xl glass-card bg-white dark:bg-obsidian-100 text-zinc-900 dark:text-ivory border border-gold/35 p-4 sm:p-8 shadow-2xl"
          : "w-full rounded-2xl glass-card bg-white dark:bg-obsidian-100 text-zinc-900 dark:text-ivory border border-gold/35 p-4 sm:p-8 shadow-2xl"
      }
    >
      {isModal && onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close checkout"
          className="absolute top-4 right-4 p-2 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-gold-dark dark:hover:text-gold transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      )}

      <div className="mb-5">
        <div className="flex flex-wrap items-center gap-2 text-[10px] font-bold tracking-[0.16em] uppercase text-gold-dark dark:text-gold mb-2">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gold/15 border border-gold/35">
            1. Details
          </span>
          <span className="text-zinc-500 dark:text-zinc-400">→</span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-gold/10 border border-gold/30">
            2. Pay ₹{formatInr(payableAmount)}
          </span>
          <span className="text-zinc-500 dark:text-zinc-400">→</span>
          <span className="text-zinc-600 dark:text-zinc-400">3. Instant Reader</span>
        </div>
        <h3 className="font-display text-2xl sm:text-3xl font-bold text-zinc-900 dark:text-ivory">
          {t.title}
        </h3>
        <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-300 mt-1">
          {t.subtitle}
        </p>
        {creatorSlug && (
          <div className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-emerald-500/10 border border-emerald-500/35 text-[11px] font-semibold text-emerald-800 dark:text-emerald-300">
            <span>
              Creator Club Partner Link: @{creatorSlug}
              {sourcePlatform && sourcePlatform !== "direct"
                ? ` via ${sourcePlatform}`
                : ""}
            </span>
          </div>
        )}
      </div>

      {shareLinkOrder ? (
        <div
          data-testid="share-payment-link-panel"
          className="space-y-4 rounded-xl border border-gold/45 bg-gold/10 p-4 sm:p-5 text-zinc-900 dark:text-ivory"
        >
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-gold-dark dark:text-gold">
                {lang === "hi"
                  ? "शेयर करने योग्य पेमेंट लिंक तैयार है"
                  : "SHAREABLE UPI / FRIEND PAYMENT LINK READY"}
              </p>
              <p className="text-sm font-semibold mt-0.5">
                Order #{shareLinkOrder.orderNumber} • ₹
                {formatInr(shareLinkOrder.amountInr)}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShareLinkOrder(null)}
              className="text-xs text-zinc-500 dark:text-zinc-400 hover:text-gold"
            >
              Edit Details
            </button>
          </div>

          <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
            {lang === "hi"
              ? "अगर आपके ब्राउज़र में PhonePe/Paytm न दिखे या आप किसी और (दोस्त/परिवार) से पेमेंट करवाना चाहते हैं, तो नीचे से पेमेंट पेज खोलें या WhatsApp पर लिंक शेयर करें। पेमेंट होते ही किताब अपने आप खुल जाएगी!"
              : "Open this Razorpay Hosted Page in Chrome (supports PhonePe, GPay, Paytm & QR Code) OR forward it to a friend/family member so they can pay for you. Your book unlocks here automatically as soon as payment completes."}
          </p>

          <div className="flex items-center gap-2 rounded-lg bg-white dark:bg-obsidian-200 border border-zinc-300 dark:border-zinc-700 px-3 py-2">
            <span className="text-xs font-mono truncate flex-1 select-all text-zinc-800 dark:text-zinc-200">
              {shareLinkOrder.paymentLinkUrl}
            </span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard
                  ?.writeText(shareLinkOrder.paymentLinkUrl)
                  .catch(() => {});
                setCopiedLink(true);
                setTimeout(() => setCopiedLink(false), 2000);
              }}
              className="px-2.5 py-1 rounded-md bg-gold/20 text-gold-dark dark:text-gold text-xs font-bold inline-flex items-center gap-1 shrink-0"
            >
              {copiedLink ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <a
              href={shareLinkOrder.paymentLinkUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="py-3 px-4 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-lg hover:brightness-105"
            >
              <ExternalLink className="w-4 h-4 shrink-0" />
              <span>
                {lang === "hi"
                  ? "पेमेंट पेज खोलें (UPI/QR)"
                  : "Open Payment Page (UPI / QR)"}
              </span>
            </a>

            <a
              href={`https://wa.me/?text=${encodeURIComponent(
                `Please pay ₹${formatInr(
                  shareLinkOrder.amountInr
                )} for my ${brandConfig.name} e-book (${
                  shareLinkOrder.orderNumber
                }) using PhonePe/GPay/Paytm here: ${
                  shareLinkOrder.paymentLinkUrl
                }`
              )}`}
              target="_blank"
              rel="noopener noreferrer"
              className="py-3 px-4 rounded-xl border border-emerald-500/45 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 hover:bg-emerald-500/20"
            >
              <Share2 className="w-4 h-4 shrink-0" />
              <span>
                {lang === "hi"
                  ? "WhatsApp से दोस्त को भेजें"
                  : "Send to Friend on WhatsApp"}
              </span>
            </a>
          </div>

          <button
            type="button"
            onClick={() => {
              if (onClose) onClose();
              router.push(
                `/thank-you?orderId=${encodeURIComponent(
                  shareLinkOrder.gatewayOrderId
                )}`
              );
            }}
            className="w-full py-2.5 rounded-xl border border-gold/40 text-xs font-bold text-gold-dark dark:text-gold hover:bg-gold/10"
          >
            {lang === "hi"
              ? "पेमेंट हो गया? अभी स्टेटस चेक करें और किताब खोलें →"
              : "Already Paid on Link? Verify & Open Book →"}
          </button>
        </div>
      ) : devOrder ? (
        <div className="space-y-4 rounded-xl border border-gold/40 bg-gold/10 p-5 text-zinc-900 dark:text-ivory">
          <p className="text-xs font-bold uppercase tracking-wider text-gold-dark dark:text-gold">
            Local Dev Sandbox Mode (Gateway Keys Not Set)
          </p>
          <p className="text-sm">
            Pending order <strong>#{devOrder.orderNumber}</strong> created for{" "}
            <strong>₹{devOrder.amountInr.toLocaleString("en-IN")}</strong>.
          </p>
          <p className="text-xs text-zinc-600 dark:text-zinc-300">
            Click below to dispatch a signed sandbox webhook and test the full
            server verification flow.
          </p>
          <button
            type="button"
            disabled={submitting}
            onClick={triggerDevWebhook}
            className="w-full py-3 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm hover:brightness-105 disabled:opacity-60"
          >
            {submitting
              ? "Verifying Sandbox Payment..."
              : "Simulate Signed Sandbox Payment"}
          </button>
        </div>
      ) : (
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          onFocus={() => {
            if (!window.Razorpay) void loadRazorpayScript();
          }}
          className="space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 mb-1.5">
                {t.nameLabel}
              </label>
              <input
                type="text"
                name="name"
                autoComplete="name"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rahul Verma"
                className="w-full px-3.5 py-3 rounded-xl bg-white dark:bg-obsidian-200 text-zinc-900 dark:text-ivory placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border border-zinc-300 dark:border-zinc-700 text-sm focus:border-gold focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 mb-1.5">
                {t.phoneLabel}
              </label>
              <input
                type="tel"
                name="phone"
                autoComplete="tel"
                inputMode="numeric"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
                className="w-full px-3.5 py-3 rounded-xl bg-white dark:bg-obsidian-200 text-zinc-900 dark:text-ivory placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border border-zinc-300 dark:border-zinc-700 text-sm focus:border-gold focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 mb-1.5">
              {t.emailLabel}
            </label>
            <input
              type="email"
              name="email"
              autoComplete="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="rahul@gmail.com"
              className="w-full px-3.5 py-3 rounded-xl bg-white dark:bg-obsidian-200 text-zinc-900 dark:text-ivory placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border border-zinc-300 dark:border-zinc-700 text-sm focus:border-gold focus:outline-none"
            />
          </div>

          {!showCoupon ? (
            <button
              type="button"
              onClick={() => setShowCoupon(true)}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-gold-dark dark:text-gold hover:underline"
            >
              <Tag className="w-3.5 h-3.5" />
              <span>{t.couponLabel}</span>
            </button>
          ) : (
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-700 dark:text-zinc-300 mb-1.5">
                {t.couponLabel}
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-4 h-4 text-zinc-500 dark:text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={couponCode}
                    onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                    placeholder="SOVEREIGN10"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl bg-white dark:bg-obsidian-200 text-zinc-900 dark:text-ivory placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border border-zinc-300 dark:border-zinc-700 text-sm uppercase focus:border-gold focus:outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  disabled={couponLoading}
                  className="px-4 py-2.5 rounded-xl border border-gold/50 text-gold-dark dark:text-gold font-semibold text-xs uppercase tracking-wider hover:bg-gold/10"
                >
                  {couponLoading ? "..." : t.apply}
                </button>
              </div>
              {couponMsg && (
                <p
                  className={`text-xs mt-1.5 flex items-center gap-1 ${
                    appliedCoupon
                      ? "text-emerald-700 dark:text-emerald-400"
                      : "text-rose-700 dark:text-rose-400"
                  }`}
                >
                  {appliedCoupon && <CheckCircle2 className="w-3.5 h-3.5" />}
                  {couponMsg}
                </p>
              )}
            </div>
          )}

          <div className="rounded-xl bg-ivory-muted/70 dark:bg-obsidian-200/90 border border-zinc-200 dark:border-zinc-800 p-4 space-y-2">
            <p className="text-xs font-semibold text-zinc-800 dark:text-zinc-200">
              {displayTitle}
            </p>
            <div className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400">
              <span>{lang === "hi" ? "ई-बुक कीमत (Book Price)" : "Book Edition Price"}</span>
              <span>₹{formatInr(gst.bookPrice)}</span>
            </div>
            <div className="flex items-center justify-between text-xs text-zinc-600 dark:text-zinc-400">
              <span>{lang === "hi" ? "GST (18% शामिल)" : `GST (${gst.gstRatePct}% Included)`}</span>
              <span>₹{formatInr(gst.gstAmount)}</span>
            </div>
            {appliedCoupon && (
              <div className="flex items-center justify-between text-xs text-emerald-700 dark:text-emerald-400 font-medium">
                <span>Coupon ({appliedCoupon.code})</span>
                <span>-₹{formatInr(appliedCoupon.discountAmount)}</span>
              </div>
            )}
            <div className="pt-2 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-gold-dark dark:text-gold">
                {t.total} (Incl. 18% GST)
              </span>
              <div className="text-right">
                {product.compareAtPrice && product.compareAtPrice > payableAmount && (
                  <span className="text-xs line-through text-zinc-500 dark:text-zinc-400 mr-2">
                    ₹{formatInr(product.compareAtPrice)}
                  </span>
                )}
                <span className="font-display text-2xl font-bold text-gold-dark dark:text-gold">
                  ₹{formatInr(payableAmount)}
                </span>
              </div>
            </div>
          </div>

          {error && (
            <p className="text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-500/10 border border-rose-300 dark:border-rose-500/30 rounded-lg px-3 py-2 font-medium">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={submitting || creatingLink}
            className="w-full py-3.5 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm sm:text-base shadow-xl shadow-gold/20 hover:brightness-105 transition-all flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>{t.processing}</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                <span>
                  {t.payNow} • ₹{formatInr(payableAmount)}
                </span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={submitting || creatingLink}
            onClick={handleSharePaymentLink}
            data-testid="share-payment-link-btn"
            className="w-full py-2.5 px-3 rounded-xl border border-gold/45 bg-gold/5 text-gold-dark dark:text-gold font-semibold text-xs sm:text-sm hover:bg-gold/15 transition-colors flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {creatingLink ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Generating Shareable UPI / QR Link...</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {lang === "hi"
                    ? "दूसरे फोन / दोस्त से Pay करवाएं (Share UPI / QR Link)"
                    : "Pay from Another Phone / Share UPI & QR Link"}
                </span>
              </>
            )}
          </button>

          <p className="text-[11px] text-center text-zinc-500 dark:text-zinc-400 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-gold shrink-0" />
            <span>{t.secureNote}</span>
          </p>
        </form>
      )}
    </div>
  );
}
