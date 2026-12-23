"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  KeyRound,
  Lock,
  Mail,
} from "lucide-react";

export default function AccessMyBookPage() {
  const router = useRouter();
  const [tab, setTab] = useState<"password" | "magic">("password");

  // Email + Password Login
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [deviceLimitHit, setDeviceLimitHit] = useState(false);

  // Magic Link Resend / Forgot Password
  const [magicEmail, setMagicEmail] = useState("");
  const [magicMode, setMagicMode] = useState<"magic" | "forgot_password">("magic");
  const [magicLoading, setMagicLoading] = useState(false);
  const [magicMessage, setMagicMessage] = useState("");
  const [magicError, setMagicError] = useState("");

  async function handlePasswordLogin(e?: React.FormEvent, replaceOldest = false) {
    if (e) e.preventDefault();
    setLoginLoading(true);
    setLoginError("");
    setDeviceLimitHit(false);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: loginEmail,
          password: loginPassword,
          replaceOldest,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        router.replace(data.redirectTo || "/read");
        return;
      }
      if (res.status === 409 && data.error === "DEVICE_LIMIT_REACHED") {
        setDeviceLimitHit(true);
        setLoginError(
          `Device limit (${data.maxDevices}) reached. Click below to sign out your oldest device.`
        );
      } else {
        setLoginError(data.error || "Invalid email or password.");
      }
    } catch {
      setLoginError("Network error. Please try again.");
    } finally {
      setLoginLoading(false);
    }
  }

  async function handleMagicSubmit(e: React.FormEvent) {
    e.preventDefault();
    setMagicLoading(true);
    setMagicError("");
    setMagicMessage("");
    try {
      const res = await fetch("/api/access/resend", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: magicEmail, mode: magicMode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMagicError(data.error || "Unable to send access link.");
      } else {
        setMagicMessage(
          magicMode === "forgot_password"
            ? data.message +
                " Open the email link to enter your new password."
            : data.message +
                " Open the email link to read immediately and set/reset your password."
        );
        setMagicEmail("");
      }
    } catch {
      setMagicError("Network error. Please try again.");
    } finally {
      setMagicLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col justify-center items-center p-4 bg-obsidian-radial">
      <div className="w-full max-w-md glass-card bg-white dark:bg-obsidian-100 text-zinc-900 dark:text-ivory rounded-3xl p-8 border border-gold/30 space-y-6 shadow-2xl">
        <div className="text-center space-y-2">
          <Link href="/" className="inline-block">
            <Image
              src="/images/novexabooks-logo.svg"
              alt="NOVEXABOOKS"
              width={180}
              height={36}
              className="h-9 w-auto mx-auto"
            />
          </Link>
          <h1 className="font-display text-3xl font-bold pt-2 text-zinc-900 dark:text-ivory">Access My Book</h1>
          <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
            Sign in with your Email &amp; Password, or request a one-click Magic
            Link to your inbox.
          </p>
        </div>

        {/* Mode Switch Tabs */}
        <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-zinc-100 dark:bg-obsidian-200 border border-zinc-200 dark:border-zinc-800">
          <button
            type="button"
            onClick={() => setTab("password")}
            className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
              tab === "password"
                ? "bg-gold-gradient text-obsidian-900"
                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-ivory"
            }`}
          >
            <KeyRound className="w-3.5 h-3.5" />
            <span>Email &amp; Password</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("magic");
              setMagicMode("magic");
              setMagicError("");
              setMagicMessage("");
            }}
            className={`py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-colors ${
              tab === "magic"
                ? "bg-gold-gradient text-obsidian-900"
                : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-ivory"
            }`}
          >
            <Mail className="w-3.5 h-3.5" />
            <span>
              {magicMode === "forgot_password" && tab === "magic"
                ? "Forgot / Reset Password"
                : "Magic Link / Forgot"}
            </span>
          </button>
        </div>

        {tab === "password" ? (
          <form onSubmit={(e) => handlePasswordLogin(e, false)} className="space-y-4">
            <div className="relative">
              <Mail className="w-4 h-4 text-zinc-500 dark:text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-white dark:bg-obsidian-200 text-zinc-900 dark:text-ivory placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border border-zinc-300 dark:border-zinc-700 text-sm focus:border-gold focus:outline-none"
              />
            </div>

            <div className="relative">
              <Lock className="w-4 h-4 text-zinc-500 dark:text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                minLength={6}
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder="Your account password"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-white dark:bg-obsidian-200 text-zinc-900 dark:text-ivory placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border border-zinc-300 dark:border-zinc-700 text-sm focus:border-gold focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loginLoading}
              className="w-full py-3.5 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm flex items-center justify-center gap-2 hover:brightness-105 disabled:opacity-60"
            >
              <span>{loginLoading ? "Signing In..." : "Sign In & Open Book"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setTab("magic");
                  setMagicMode("forgot_password");
                  setMagicEmail(loginEmail);
                  setMagicError("");
                  setMagicMessage("");
                }}
                className="text-xs text-gold-dark dark:text-gold hover:underline font-semibold"
              >
                Forgot Password? Reset via Email →
              </button>
            </div>

            {loginError && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3.5 text-xs text-rose-400 space-y-2">
                <p>{loginError}</p>
                {deviceLimitHit && (
                  <button
                    type="button"
                    onClick={() => handlePasswordLogin(undefined, true)}
                    className="w-full py-2 rounded-lg bg-gold text-obsidian-900 font-bold text-xs"
                  >
                    Sign Out Oldest Device &amp; Continue
                  </button>
                )}
              </div>
            )}
          </form>
        ) : (
          <form onSubmit={handleMagicSubmit} className="space-y-4">
            <div className="relative">
              <Mail className="w-4 h-4 text-zinc-500 dark:text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={magicEmail}
                onChange={(e) => setMagicEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-white dark:bg-obsidian-200 text-zinc-900 dark:text-ivory placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border border-zinc-300 dark:border-zinc-700 text-sm focus:border-gold focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={magicLoading}
              className="w-full py-3.5 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm flex items-center justify-center gap-2 hover:brightness-105 disabled:opacity-60"
            >
              <span>
                {magicLoading
                  ? "Sending Email..."
                  : magicMode === "forgot_password"
                    ? "Send Password Reset Email"
                    : "Email Magic Link & Set Password"}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>

            {magicMessage && (
              <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3.5 text-xs text-emerald-400 flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{magicMessage}</span>
              </div>
            )}

            {magicError && (
              <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3.5 text-xs text-rose-400">
                {magicError}
              </div>
            )}
          </form>
        )}

        <div className="pt-4 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-600 dark:text-zinc-400">
          <Link href="/" className="hover:text-gold-dark dark:hover:text-gold">
            ← Back to Home
          </Link>
          <Link
            href="/read?preview=1"
            className="text-gold-dark dark:text-gold font-semibold hover:underline flex items-center gap-1"
          >
            <BookOpen className="w-3.5 h-3.5" />
            <span>Read 3 Pages Free →</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
