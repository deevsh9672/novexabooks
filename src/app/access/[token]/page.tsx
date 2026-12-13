"use client";

import React, { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { AlertTriangle, Loader2, ShieldAlert } from "lucide-react";

export default function ActivateMagicTokenPage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const token = params?.token || "";

  const [state, setState] = useState<
    "verifying" | "device_limit" | "error"
  >("verifying");
  const [errorMsg, setErrorMsg] = useState("");
  const [maxDevices, setMaxDevices] = useState(3);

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

  useEffect(() => {
    if (token) activate(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-obsidian-radial">
      <div className="w-full max-w-md glass-card rounded-3xl p-8 border border-gold/30 text-center space-y-5">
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
              Request Fresh Access Link
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
