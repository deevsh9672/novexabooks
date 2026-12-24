"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  AlertTriangle,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldAlert,
  ArrowRight,
} from "lucide-react";

function ActivateMagicTokenContent() {
  const params = useParams<{ token: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const token = params?.token || "";
  const resetMode = searchParams.get("reset") === "1";

  const [state, setState] = useState<
    "verifying" | "set_password" | "device_limit" | "error"
  >("verifying");
  const [errorMsg, setErrorMsg] = useState("");
  const [maxDevices, setMaxDevices] = useState(3);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [savingPwd, setSavingPwd] = useState(false);

  async function activate(evictOldest = false) {
    setState("verifying");
    try {
      const res = await fetch("/api/access/activate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, evictOldest }),
      });
      const data = await res.json();
      if (res.ok) {
        if (resetMode || !data.hasPassword) {
          setEmail(data.email || "");
          setState("set_password");
          return;
        }
        router.replace(data.redirectTo || "/read");
        return;
      }
      if (res.status === 409 && data.error === "DEVICE_LIMIT_REACHED") {
        setMaxDevices(data.maxDevices || 3);
        setState("device_limit");
        return;
      }
      setErrorMsg(data.error || "Access link is invalid or expired.");
      setState("error");
    } catch {
      setErrorMsg("Network error while activating reader session.");
      setState("error");
    }
  }

  async function handleSetPassword(e: React.FormEvent) {
    e.preventDefault();
    setSavingPwd(true);
    try {
      const res = await fetch("/api/auth/set-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      if (res.ok) {
        router.replace("/read");
        return;
      }
      const data = await res.json();
      setErrorMsg(data.error || "Could not set password");
    } finally {
      setSavingPwd(false);
    }
  }

  useEffect(() => {
    if (token) activate(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, resetMode]);

  return (
    <main className="min-h-screen flex items-start sm:items-center justify-center p-3 sm:p-4 bg-obsidian-radial overflow-y-auto">
      <div className="w-full max-w-md my-auto glass-card bg-white dark:bg-obsidian-100 text-zinc-900 dark:text-ivory rounded-2xl sm:rounded-3xl p-5 sm:p-8 border border-gold/30 text-center space-y-5 shadow-2xl">
        {state === "verifying" && (
          <>
            <Loader2 className="w-10 h-10 text-gold animate-spin mx-auto" />
            <h1 className="font-display text-2xl font-bold">
              Unlocking Your Private Reader...
            </h1>
            <p className="text-xs text-zinc-400">
              Verifying cryptographic order token &amp; device slot.
            </p>
          </>
        )}

        {state === "set_password" && (
          <form onSubmit={handleSetPassword} className="space-y-4 text-left">
            <div className="text-center space-y-2">
              <div className="w-12 h-12 rounded-xl bg-gold/15 border border-gold/30 flex items-center justify-center mx-auto">
                <KeyRound className="w-6 h-6 text-gold" />
              </div>
              <h1 className="font-display text-2xl font-bold">
                {resetMode
                  ? "Reset Your Account Password"
                  : "Set Your Account Password"}
              </h1>
              <p className="text-xs text-zinc-600 dark:text-zinc-400">
                {resetMode ? (
                  <>
                    Enter a new password for <strong>{email}</strong> to
                    immediately access your book.
                  </>
                ) : (
                  <>
                    Your purchase for <strong>{email}</strong> is unlocked! Set
                    a password so you can sign back in anytime after logging
                    out.
                  </>
                )}
              </p>
            </div>

            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={
                  resetMode
                    ? "Enter new password (min 6 characters)"
                    : "Create password (min 6 characters)"
                }
                className="w-full pl-3.5 pr-11 py-3 rounded-xl bg-white dark:bg-obsidian-200 text-zinc-900 dark:text-ivory placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border border-zinc-300 dark:border-zinc-700 text-sm focus:border-gold focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowPassword((p) => !p)}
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

            {errorMsg && (
              <p className="text-xs text-rose-400">{errorMsg}</p>
            )}

            <button
              type="submit"
              disabled={savingPwd}
              className="w-full py-3 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm flex items-center justify-center gap-2"
            >
              <span>{savingPwd ? "Saving..." : "Save Password & Open Book"}</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => router.replace("/read")}
              className="w-full py-2 text-xs text-zinc-400 hover:text-gold"
            >
              Skip for now &amp; read immediately →
            </button>
          </form>
        )}

        {state === "device_limit" && (
          <>
            <AlertTriangle className="w-10 h-10 text-gold mx-auto" />
            <h1 className="font-display text-2xl font-bold">
              Device Limit Reached ({maxDevices}/{maxDevices})
            </h1>
            <p className="text-sm text-zinc-400">
              Your order is currently active on {maxDevices} devices. You can
              sign out the oldest device to open the reader on this browser.
            </p>
            <button
              type="button"
              onClick={() => activate(true)}
              className="w-full py-3 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm"
            >
              Sign Out Oldest Device &amp; Continue
            </button>
          </>
        )}

        {state === "error" && (
          <>
            <ShieldAlert className="w-10 h-10 text-rose-400 mx-auto" />
            <h1 className="font-display text-2xl font-bold">
              Access Unavailable
            </h1>
            <p className="text-sm text-zinc-400">{errorMsg}</p>
            <Link
              href="/access"
              className="inline-block w-full py-3 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm"
            >
              Sign In or Request New Link
            </Link>
          </>
        )}
      </div>
    </main>
  );
}

export default function ActivateMagicTokenPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center p-4 bg-obsidian-radial">
          <Loader2 className="w-10 h-10 text-gold animate-spin" />
        </div>
      }
    >
      <ActivateMagicTokenContent />
    </Suspense>
  );
}
