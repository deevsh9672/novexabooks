"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Eye, EyeOff, Lock, Shield, Loader2 } from "lucide-react";

export default function AdminLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        credentials: "include",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: email.trim(), password }),
      });
      let data: { error?: string } = {};
      try {
        data = (await res.json()) as { error?: string };
      } catch {
        data = {};
      }
      if (!res.ok) {
        setError(data.error || `Login failed (${res.status})`);
        setLoading(false);
        return;
      }
      // Full browser navigation guarantees mobile browsers/WebViews commit the fresh HttpOnly cookie before SSR checks /admin
      window.location.assign("/admin");
    } catch {
      setError("Network error. Please check your internet and retry.");
      setLoading(false);
    }
  }

  return (
    <main className="dark min-h-screen flex items-start sm:items-center justify-center p-3 sm:p-4 bg-obsidian bg-obsidian-radial text-ivory overflow-y-auto">
      <div className="w-full max-w-md my-auto glass-card rounded-2xl sm:rounded-3xl p-5 sm:p-8 border border-gold/30 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-gold/15 border border-gold/30 flex items-center justify-center mx-auto">
            <Shield className="w-6 h-6 text-gold" />
          </div>
          <p className="text-xs font-bold tracking-[0.2em] uppercase text-gold">
            ADMINISTRATION
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold">Novexabooks Console</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
              Admin Email
            </label>
            <input
              type="email"
              inputMode="email"
              autoCapitalize="none"
              autoCorrect="off"
              spellCheck={false}
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="admin@novexabooks.com"
              className="w-full px-3.5 py-2.5 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm text-ivory placeholder:text-zinc-500 focus:border-gold focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-zinc-400 mb-1.5">
              Passcode
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full pl-3.5 pr-11 py-2.5 rounded-xl bg-obsidian-200 border border-zinc-800 text-sm text-ivory placeholder:text-zinc-500 focus:border-gold focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
                aria-label={showPassword ? "Hide passcode" : "Show passcode"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-gold"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          {error && (
            <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm flex items-center justify-center gap-2 hover:brightness-105 disabled:opacity-60"
          >
            {loading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Lock className="w-4 h-4" />
            )}
            <span>Sign In to Admin</span>
          </button>
        </form>

        <div className="pt-2 border-t border-zinc-800 text-center">
          <Link href="/" className="text-xs text-zinc-400 hover:text-gold">
            ← Back to Website
          </Link>
        </div>
      </div>
    </main>
  );
}
