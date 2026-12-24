"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Lock,
  Mail,
  ShieldCheck,
  X,
} from "lucide-react";
import { useThemeLang } from "./providers/ThemeLangProvider";

interface AccessLoginCardProps {
  isModal?: boolean;
  onClose?: () => void;
}

export function AccessLoginCard({
  isModal = false,
  onClose,
}: AccessLoginCardProps) {
  const router = useRouter();
  const { lang } = useThemeLang();
  const isHi = lang === "hi";

  const [tab, setTab] = useState<"password" | "magic">("password");

  // Email + Password Login
  const [loginEmail, setLoginEmail] = useState("");
  const [loginPassword, setLoginPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loginLoading, setLoginLoading] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [deviceLimitHit, setDeviceLimitHit] = useState(false);

  // Magic Link Resend / Forgot Password
  const [magicEmail, setMagicEmail] = useState("");
  const [magicMode, setMagicMode] = useState<"magic" | "forgot_password">(
    "magic"
  );
  const [magicLoading, setMagicLoading] = useState(false);
  const [magicMessage, setMagicMessage] = useState("");
  const [magicError, setMagicError] = useState("");

  async function handlePasswordLogin(
    e?: React.FormEvent,
    replaceOldest = false
  ) {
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
        if (onClose) onClose();
        router.replace(data.redirectTo || "/read");
        return;
      }
      if (res.status === 409 && data.error === "DEVICE_LIMIT_REACHED") {
        setDeviceLimitHit(true);
        setLoginError(
          isHi
            ? `डिवाइस सीमा (${data.maxDevices}) पूरी हो गई है। सबसे पुराने डिवाइस को साइन आउट करने के लिए नीचे क्लिक करें।`
            : `Device limit (${data.maxDevices}) reached. Click below to sign out your oldest device.`
        );
      } else {
        setLoginError(
          data.error ||
            (isHi
              ? "ईमेल या पासवर्ड गलत है।"
              : "Invalid email or password.")
        );
      }
    } catch {
      setLoginError(
        isHi
          ? "नेटवर्क त्रुटि। कृपया पुनः प्रयास करें।"
          : "Network error. Please try again."
      );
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
        setMagicError(
          data.error ||
            (isHi
              ? "एक्सेस लिंक भेजने में असमर्थ।"
              : "Unable to send access link.")
        );
      } else {
        setMagicMessage(
          magicMode === "forgot_password"
            ? `${data.message} ${
                isHi
                  ? "नया पासवर्ड सेट करने के लिए अपने ईमेल में आए लिंक को खोलें।"
                  : "Open the email link to enter your new password."
              }`
            : `${data.message} ${
                isHi
                  ? "तुरंत पढ़ने और पासवर्ड सेट करने के लिए ईमेल में आए लिंक को खोलें।"
                  : "Open the email link to read immediately and set/reset your password."
              }`
        );
        setMagicEmail("");
      }
    } catch {
      setMagicError(
        isHi
          ? "नेटवर्क त्रुटि। कृपया पुनः प्रयास करें।"
          : "Network error. Please try again."
      );
    } finally {
      setMagicLoading(false);
    }
  }

  return (
    <div className="relative w-full max-w-md my-auto glass-card bg-white dark:bg-obsidian-100 text-zinc-900 dark:text-ivory rounded-2xl sm:rounded-3xl p-4 sm:p-8 border border-gold/35 space-y-4 sm:space-y-5 shadow-2xl">
      {isModal && onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Close login modal"
          className="absolute top-4 right-4 p-1.5 rounded-lg text-zinc-500 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-ivory hover:bg-zinc-100 dark:hover:bg-obsidian-200 transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
      )}

      <div className="text-center space-y-2">
        {isModal ? (
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold/15 border border-gold/35 text-[10px] font-bold tracking-[0.18em] uppercase text-gold-dark dark:text-gold">
            <KeyRound className="w-3.5 h-3.5" />
            <span>{isHi ? "मेम्बर लॉगिन" : "MEMBER ACCESS LOGIN"}</span>
          </div>
        ) : (
          <Link href="/" className="inline-block">
            <Image
              src="/images/novexabooks-logo.svg"
              alt="NOVEXABOOKS"
              width={180}
              height={36}
              className="h-9 w-auto mx-auto"
            />
          </Link>
        )}

        <h2 className="font-display text-xl sm:text-3xl font-bold pt-1 text-zinc-900 dark:text-ivory">
          {isHi ? "अपनी किताब पढ़ें (लॉगिन)" : "Access My Book"}
        </h2>
        <p className="text-xs sm:text-sm text-zinc-600 dark:text-zinc-400">
          {isHi
            ? "अपने खरीदे हुए ईमेल और पासवर्ड से लॉगिन करें, या ईमेल पर मैजिक लिंक मँगवाएँ।"
            : "Sign in with your Email ID & Password, or request a one-click Magic Link to your inbox."}
        </p>
      </div>

      {/* Mode Switch Tabs */}
      <div className="grid grid-cols-2 gap-1.5 sm:gap-2 p-1 rounded-xl bg-zinc-100 dark:bg-obsidian-200 border border-zinc-200 dark:border-zinc-800">
        <button
          type="button"
          onClick={() => setTab("password")}
          className={`py-2 px-1.5 sm:px-2 rounded-lg text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1 sm:gap-1.5 transition-colors ${
            tab === "password"
              ? "bg-gold-gradient text-obsidian-900"
              : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-ivory"
          }`}
        >
          <KeyRound className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">{isHi ? "ईमेल और पासवर्ड" : "Email & Password"}</span>
        </button>
        <button
          type="button"
          onClick={() => {
            setTab("magic");
            setMagicMode("magic");
            setMagicError("");
            setMagicMessage("");
          }}
          className={`py-2 px-1.5 sm:px-2 rounded-lg text-[11px] sm:text-xs font-bold flex items-center justify-center gap-1 sm:gap-1.5 transition-colors ${
            tab === "magic"
              ? "bg-gold-gradient text-obsidian-900"
              : "text-zinc-600 dark:text-zinc-400 hover:text-zinc-900 dark:hover:text-ivory"
          }`}
        >
          <Mail className="w-3.5 h-3.5 shrink-0" />
          <span className="truncate">
            {magicMode === "forgot_password" && tab === "magic"
              ? isHi
                ? "पासवर्ड रीसेट"
                : "Forgot / Reset"
              : isHi
                ? "मैजिक लिंक"
                : "Magic Link / Forgot"}
          </span>
        </button>
      </div>

      {tab === "password" ? (
        <form
          onSubmit={(e) => handlePasswordLogin(e, false)}
          className="space-y-3.5"
        >
          <div className="space-y-1">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
              {isHi ? "रजिस्टर्ड ईमेल आईडी" : "Registered Email ID"}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-zinc-500 dark:text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                name="email"
                required
                autoComplete="email"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-white dark:bg-obsidian-200 text-zinc-900 dark:text-ivory placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border border-zinc-300 dark:border-zinc-700 text-sm focus:border-gold focus:outline-none"
              />
            </div>
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
              {isHi ? "पासवर्ड" : "Password"}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-zinc-500 dark:text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? "text" : "password"}
                name="password"
                required
                minLength={6}
                autoComplete="current-password"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                placeholder={isHi ? "अपना पासवर्ड दर्ज करें" : "Enter your password"}
                className="w-full pl-10 pr-11 py-3 rounded-xl bg-white dark:bg-obsidian-200 text-zinc-900 dark:text-ivory placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border border-zinc-300 dark:border-zinc-700 text-sm focus:border-gold focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 dark:text-zinc-400 hover:text-gold"
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loginLoading}
            className="w-full py-3.5 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm flex items-center justify-center gap-2 hover:brightness-105 disabled:opacity-60 shadow-lg shadow-gold/20"
          >
            <span>
              {loginLoading
                ? isHi
                  ? "लॉगिन हो रहा है..."
                  : "Signing In..."
                : isHi
                  ? "लॉगिन करें और किताब पढ़ें"
                  : "Sign In & Open Book"}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <div className="flex items-center justify-between gap-2 pt-0.5">
            <span className="text-[11px] text-zinc-500 dark:text-zinc-400">
              {isHi ? "पासवर्ड नहीं बना?" : "First time after purchase?"}
            </span>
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
              {isHi
                ? "ईमेल से पासवर्ड सेट / रीसेट करें →"
                : "Set / Reset Password via Email →"}
            </button>
          </div>

          {loginError && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3.5 text-xs text-rose-600 dark:text-rose-400 space-y-2">
              <p>{loginError}</p>
              {deviceLimitHit && (
                <button
                  type="button"
                  onClick={() => handlePasswordLogin(undefined, true)}
                  className="w-full py-2 rounded-lg bg-gold text-obsidian-900 font-bold text-xs"
                >
                  {isHi
                    ? "पुराना डिवाइस साइन आउट करें और आगे बढ़ें"
                    : "Sign Out Oldest Device & Continue"}
                </button>
              )}
            </div>
          )}
        </form>
      ) : (
        <form onSubmit={handleMagicSubmit} className="space-y-4">
          <div className="space-y-1">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-zinc-600 dark:text-zinc-400">
              {isHi ? "खरीदारी वाली ईमेल आईडी" : "Purchase Email ID"}
            </label>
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
          </div>

          <button
            type="submit"
            disabled={magicLoading}
            className="w-full py-3.5 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm flex items-center justify-center gap-2 hover:brightness-105 disabled:opacity-60"
          >
            <span>
              {magicLoading
                ? isHi
                  ? "ईमेल भेजा जा रहा है..."
                  : "Sending Email..."
                : magicMode === "forgot_password"
                  ? isHi
                    ? "पासवर्ड सेट/रीसेट ईमेल भेजें"
                    : "Send Password Reset Email"
                  : isHi
                    ? "ईमेल पर मैजिक लिंक भेजें"
                    : "Email Magic Link & Set Password"}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>

          {magicMessage && (
            <div className="rounded-xl bg-emerald-500/10 border border-emerald-500/30 p-3.5 text-xs text-emerald-700 dark:text-emerald-400 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{magicMessage}</span>
            </div>
          )}

          {magicError && (
            <div className="rounded-xl bg-rose-500/10 border border-rose-500/30 p-3.5 text-xs text-rose-600 dark:text-rose-400">
              {magicError}
            </div>
          )}
        </form>
      )}

      <div className="rounded-xl bg-zinc-50 dark:bg-obsidian-200/80 border border-zinc-200 dark:border-zinc-800 p-3 text-[11px] text-zinc-600 dark:text-zinc-400 flex items-start gap-2">
        <ShieldCheck className="w-4 h-4 text-gold shrink-0 mt-0.5" />
        <span>
          {isHi
            ? "नए ग्राहक पेमेंट के बाद आए ईमेल लिंक से अपना पासवर्ड सेट कर सकते हैं, फिर कभी भी ईमेल + पासवर्ड से लॉगिन करें।"
            : "Purchased earlier? Sign in directly with your Email & Password, or send a one-click Magic Link to set your password anytime."}
        </span>
      </div>

      <div className="pt-3 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-600 dark:text-zinc-400">
        {isModal && onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="hover:text-gold-dark dark:hover:text-gold font-medium"
          >
            ← {isHi ? "वापस होम पर" : "Back to Home"}
          </button>
        ) : (
          <Link href="/" className="hover:text-gold-dark dark:hover:text-gold">
            ← {isHi ? "वापस होम पर" : "Back to Home"}
          </Link>
        )}
        <Link
          href="/read?preview=1"
          onClick={() => {
            if (onClose) onClose();
          }}
          className="text-gold-dark dark:text-gold font-semibold hover:underline flex items-center gap-1"
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>{isHi ? "3 पेज फ्री पढ़ें →" : "Read 3 Pages Free →"}</span>
        </Link>
      </div>
    </div>
  );
}
