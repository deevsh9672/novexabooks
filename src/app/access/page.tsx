"use client";

import React, { useState } from "react";
import Link from "next/link";
import { BookOpen, CheckCircle2, Mail, ArrowRight } from "lucide-react";
import { brandConfig } from "@/config/brand";

export default function AccessMyBookPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");
    try {
      const res = await fetch("/api/access/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Unable to send access link.");
      } else {
        setMessage(data.message);
        setEmail("");
      }
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-center items-center p-4 bg-obsidian-radial">
      <div className="w-full max-w-md glass-card rounded-3xl p-8 border border-gold/30 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-gold/15 border border-gold/30 flex items-center justify-center mx-auto">
            <BookOpen className="w-6 h-6 text-gold" />
          </div>
          <p className="text-xs font-bold tracking-[0.2em] uppercase text-gold">
            {brandConfig.name} READER PORTAL
          </p>
          <h1 className="font-display text-3xl font-bold">Access My Book</h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Enter the email you used at checkout. We&apos;ll send your instant
            magic reading link — no password needed.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="relative">
            <Mail className="w-4 h-4 text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@domain.com"
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-zinc-50 dark:bg-obsidian-200 border border-zinc-300 dark:border-zinc-800 text-sm focus:border-gold focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm flex items-center justify-center gap-2 hover:brightness-105 disabled:opacity-60"
          >
            <span>{loading ? "Sending Link..." : "Email My Access Link"}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {message && (
          <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3.5 text-xs text-emerald-400 flex items-start gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{message}</span>
          </div>
        )}

        {error && (
          <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3.5 text-xs text-rose-400">
            {error}
          </div>
        )}

        <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex items-center justify-between text-xs text-zinc-500">
          <Link href="/" className="hover:text-gold">
            ← Back to Home
          </Link>
          <Link href="/read" className="text-gold hover:underline">
            Already signed in? Resume →
          </Link>
        </div>
      </div>
    </div>
  );
}
