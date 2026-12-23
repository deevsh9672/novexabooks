"use client";

import React, { useEffect, useState } from "react";
import { Gift, X, ArrowRight } from "lucide-react";

interface ExitIntentPopupProps {
  onApplyCoupon: (code: string) => void;
}

export function ExitIntentPopup({ onApplyCoupon }: ExitIntentPopupProps) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (sessionStorage.getItem("sovereign_exit_shown")) return;

    const handleMouseLeave = (e: MouseEvent) => {
      if (e.clientY <= 10) {
        sessionStorage.setItem("sovereign_exit_shown", "1");
        setOpen(true);
        document.removeEventListener("mouseleave", handleMouseLeave);
      }
    };

    const timer = setTimeout(() => {
      document.addEventListener("mouseleave", handleMouseLeave);
    }, 5000);

    return () => {
      clearTimeout(timer);
      document.removeEventListener("mouseleave", handleMouseLeave);
    };
  }, []);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    try {
      await fetch("/api/subscribers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source: "exit-intent" }),
      });
      setSubmitted(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-up">
      <div className="relative w-full max-w-md rounded-2xl glass-card bg-white dark:bg-obsidian-100 text-zinc-900 dark:text-ivory border border-gold/40 p-6 sm:p-8 shadow-2xl">
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Close popup"
          className="absolute top-4 right-4 p-1.5 text-zinc-500 dark:text-zinc-400 hover:text-gold"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="w-12 h-12 rounded-xl bg-gold/15 border border-gold/30 flex items-center justify-center mb-4">
          <Gift className="w-6 h-6 text-gold-dark dark:text-gold" />
        </div>

        {submitted ? (
          <div className="space-y-4">
            <h3 className="font-display text-2xl font-bold">
              Your Privilege Code is Unlocked
            </h3>
            <p className="text-sm text-zinc-700 dark:text-zinc-300">
              Use code{" "}
              <span className="font-mono font-bold text-gold-dark dark:text-gold px-2 py-0.5 rounded bg-gold/15">
                SOVEREIGN10
              </span>{" "}
              for an instant 10% reduction.
            </p>
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                onApplyCoupon("SOVEREIGN10");
              }}
              className="w-full py-3 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm flex items-center justify-center gap-2"
            >
              <span>Apply Code &amp; Unlock Book</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <h3 className="font-display text-2xl font-bold leading-snug">
              Before You Leave — Take 10% Off + Chapter 1 Notes
            </h3>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Enter your email to receive an instant 10% launch coupon and our
              weekly asymmetric wealth memo.
            </p>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your best email"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white dark:bg-obsidian-200 text-zinc-900 dark:text-ivory placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border border-zinc-300 dark:border-zinc-700 text-sm focus:border-gold focus:outline-none"
            />
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm hover:brightness-105"
            >
              {loading ? "Unlocking..." : "Send My 10% Coupon"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
