"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Loader2,
  Mail,
  XCircle,
} from "lucide-react";
import { trackPurchaseEvent } from "@/components/AnalyticsScripts";

function ThankYouInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const razorpayOrderId = searchParams.get("orderId") || "";

  const [status, setStatus] = useState<
    "loading" | "pending" | "paid" | "failed" | "refunded" | "not_found"
  >("loading");
  const [info, setInfo] = useState<{
    orderNumber?: string;
    amountInr?: number;
    productTitle?: string;
    canAutoEnter?: boolean;
  }>({});
  const [claiming, setClaiming] = useState(false);
  const trackedRef = useRef(false);

  useEffect(() => {
    if (!razorpayOrderId) {
      setStatus("not_found");
      return;
    }

    let cancelled = false;
    let attempts = 0;

    async function poll() {
      try {
        const res = await fetch(
          `/api/orders/status?orderId=${encodeURIComponent(razorpayOrderId)}`,
          { cache: "no-store" }
        );
        if (!res.ok) {
          if (!cancelled) setStatus("not_found");
          return;
        }
        const data = await res.json();
        if (cancelled) return;

        setInfo({
          orderNumber: data.orderNumber,
          amountInr: data.amountInr,
          productTitle: data.productTitle,
          canAutoEnter: data.canAutoEnter,
        });
        setStatus(data.status);

        if (data.status === "paid" && !trackedRef.current) {
          trackedRef.current = true;
          trackPurchaseEvent(data.amountInr || 0, data.orderNumber || "");
          return;
        }

        if (data.status === "pending" && attempts < 20) {
          attempts += 1;
          setTimeout(poll, 2000);
        }
      } catch {
        if (!cancelled && attempts < 10) {
          attempts += 1;
          setTimeout(poll, 2500);
        }
      }
    }

    poll();
    return () => {
      cancelled = true;
    };
  }, [razorpayOrderId]);

  async function handleOpenReader() {
    setClaiming(true);
    try {
      const res = await fetch("/api/orders/claim-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ razorpayOrderId }),
      });
      if (res.ok) {
        router.push("/read");
        return;
      }
      router.push("/access");
    } finally {
      setClaiming(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-obsidian-radial">
      <div className="w-full max-w-lg glass-card rounded-3xl p-8 sm:p-10 border border-gold/30 text-center space-y-6">
        {(status === "loading" || status === "pending") && (
          <>
            <div className="w-16 h-16 rounded-full bg-gold/15 border border-gold/30 flex items-center justify-center mx-auto">
              <Loader2 className="w-8 h-8 text-gold animate-spin" />
            </div>
            <h1 className="font-display text-3xl font-bold">
              Confirming Your Payment...
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              Waiting for Razorpay&apos;s verified server webhook confirmation.
              This usually takes 2–5 seconds.
            </p>
            <div className="inline-flex items-center gap-2 text-xs text-gold">
              <Clock className="w-3.5 h-3.5" />
              <span>Order Ref: {info.orderNumber || razorpayOrderId}</span>
            </div>
          </>
        )}

        {status === "paid" && (
          <>
            <div className="w-16 h-16 rounded-full bg-emerald-500/15 border border-emerald-500/40 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-9 h-9 text-emerald-400" />
            </div>
            <div className="space-y-2">
              <p className="text-xs font-bold tracking-[0.2em] uppercase text-gold">
                PAYMENT VERIFIED • ORDER #{info.orderNumber}
              </p>
              <h1 className="font-display text-3xl sm:text-4xl font-bold">
                Welcome Inside.
              </h1>
              <p className="text-sm text-zinc-600 dark:text-zinc-300">
                Your edition of <strong>{info.productTitle}</strong> (₹
                {info.amountInr?.toLocaleString("en-IN")}) is unlocked. We have
                also emailed your private magic link.
              </p>
            </div>

            {info.canAutoEnter ? (
              <button
                type="button"
                onClick={handleOpenReader}
                disabled={claiming}
                className="w-full py-4 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-base shadow-xl shadow-gold/20 hover:brightness-105 flex items-center justify-center gap-2"
              >
                {claiming ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <BookOpen className="w-5 h-5" />
                )}
                <span>Open My Book Now</span>
              </button>
            ) : (
              <div className="rounded-xl bg-gold/10 border border-gold/30 p-4 text-sm flex items-center justify-center gap-2">
                <Mail className="w-4 h-4 text-gold shrink-0" />
                <span>Check your email inbox for your one-click reader link.</span>
              </div>
            )}

            <div className="pt-2 flex items-center justify-center gap-4 text-xs text-zinc-500">
              <Link href="/access" className="hover:text-gold">
                Resend Access Email
              </Link>
              <span>•</span>
              <Link href="/" className="hover:text-gold">
                Back to Home
              </Link>
            </div>
          </>
        )}

        {(status === "failed" || status === "refunded" || status === "not_found") && (
          <>
            <div className="w-16 h-16 rounded-full bg-rose-500/15 border border-rose-500/40 flex items-center justify-center mx-auto">
              <XCircle className="w-8 h-8 text-rose-400" />
            </div>
            <h1 className="font-display text-3xl font-bold">
              {status === "refunded"
                ? "Order Refunded"
                : status === "failed"
                  ? "Payment Failed"
                  : "Order Not Found"}
            </h1>
            <p className="text-sm text-zinc-500 dark:text-zinc-400">
              If any amount was debited, it will be automatically refunded by
              your bank within 5–7 business days.
            </p>
            <div className="flex flex-col sm:flex-row gap-3">
              <Link
                href="/checkout"
                className="flex-1 py-3 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm"
              >
                Try Checkout Again
              </Link>
              <Link
                href="/access"
                className="flex-1 py-3 rounded-xl border border-zinc-700 text-sm font-semibold"
              >
                Access Existing Order
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function ThankYouPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="w-8 h-8 text-gold animate-spin" />
        </div>
      }
    >
      <ThankYouInner />
    </Suspense>
  );
}
