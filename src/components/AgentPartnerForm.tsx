"use client";

import React, { useEffect, useState } from "react";
import {
  BadgeCheck,
  CheckCircle2,
  CreditCard,
  Loader2,
  Phone,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { useThemeLang } from "./providers/ThemeLangProvider";

export function AgentPartnerForm({
  embedded = false,
  onSuccess,
}: {
  embedded?: boolean;
  onSuccess?: () => void;
}) {
  const { lang } = useThemeLang();
  const [name, setName] = useState("");
  const [aadhaarNumber, setAadhaarNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submittedDone, setSubmittedDone] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") {
      if (
        localStorage.getItem("novexabooks_agent_submitted") === "1" ||
        document.cookie.includes("novexabooks_agent_submitted=1")
      ) {
        setSubmittedDone(true);
        return;
      }
    }
    let cancelled = false;
    fetch("/api/agent-leads", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (cancelled || !d?.submitted) return;
        if (typeof window !== "undefined") {
          localStorage.setItem("novexabooks_agent_submitted", "1");
        }
        setSubmittedDone(true);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg("");
    setSuccessMsg("");
    setSubmitting(true);

    try {
      const res = await fetch("/api/agent-leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name, aadhaarNumber, phone, city }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 409 && data.alreadySubmitted) {
          if (typeof window !== "undefined") {
            localStorage.setItem("novexabooks_agent_submitted", "1");
          }
          setSubmittedDone(true);
          if (onSuccess) onSuccess();
          return;
        }
        setErrorMsg(data.error || "Please check your details and try again.");
        setSubmitting(false);
        return;
      }
      if (typeof window !== "undefined") {
        localStorage.setItem("novexabooks_agent_submitted", "1");
      }
      setSuccessMsg(
        lang === "hi"
          ? "आवेदन प्राप्त हुआ! हमारी पार्टनर टीम जल्द ही आपसे संपर्क करेगी।"
          : data.message
      );
      setName("");
      setAadhaarNumber("");
      setPhone("");
      setCity("");
      setSubmittedDone(true);
      if (onSuccess) onSuccess();
    } catch {
      setErrorMsg("Network error. Please retry.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submittedDone) {
    return null;
  }

  return (
    <div
      id="agent-partner"
      className={embedded ? "w-full" : "mt-14 max-w-3xl mx-auto"}
    >
      <div
        className={
          embedded
            ? "space-y-5 text-ivory"
            : "glass-card bg-white dark:bg-obsidian-100 text-zinc-900 dark:text-ivory rounded-3xl p-6 sm:p-10 border border-gold/35 shadow-2xl space-y-6"
        }
      >
        <div className="space-y-2 text-center">
          <span className={`inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.2em] uppercase ${embedded ? "text-gold" : "text-gold-dark dark:text-gold"}`}>
            <BadgeCheck className="w-4 h-4" />
            {lang === "hi"
              ? "पार्टनर / इंश्योरेंस एजेंट आवेदन"
              : "CERTIFIED PARTNER / INSURANCE AGENT"}
          </span>
          <h3 className="font-display text-2xl sm:text-3xl font-bold">
            {lang === "hi"
              ? "क्या आप इंश्योरेंस / पार्टनर एजेंट बनकर काम करना चाहते हैं?"
              : "Want to Work as a Certified Insurance & Partner Agent?"}
          </h3>
          <p className={`text-xs sm:text-sm max-w-xl mx-auto ${embedded ? "text-zinc-300" : "text-zinc-600 dark:text-zinc-400"}`}>
            {lang === "hi"
              ? "सीधा यह फॉर्म भरें। अपना नाम, 12-अंकों का आधार नंबर और मोबाइल नंबर दर्ज करें — हमारी टीम 24 घंटे में ऑनबोर्डिंग कॉल करेगी।"
              : "Fill out this quick onboarding form below with your Full Name, 12-digit Aadhaar Number, and Mobile Number to start earning recurring commissions."}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${embedded ? "text-zinc-300" : "text-zinc-700 dark:text-zinc-300"}`}>
              {lang === "hi" ? "पूरा नाम" : "Full Name"}
            </label>
            <div className="relative">
              <UserCheck className="w-4 h-4 text-zinc-500 dark:text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Rajesh Kumar"
                className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm focus:border-gold focus:outline-none ${embedded ? "bg-obsidian-200 border-zinc-700 text-ivory placeholder:text-zinc-500" : "bg-white dark:bg-obsidian-200 text-zinc-900 dark:text-ivory placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border-zinc-300 dark:border-zinc-700"}`}
              />
            </div>
          </div>

          <div>
            <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${embedded ? "text-zinc-300" : "text-zinc-700 dark:text-zinc-300"}`}>
              {lang === "hi" ? "मोबाइल नंबर" : "Mobile Number"}
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-zinc-500 dark:text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="9876543210"
                className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm focus:border-gold focus:outline-none ${embedded ? "bg-obsidian-200 border-zinc-700 text-ivory placeholder:text-zinc-500" : "bg-white dark:bg-obsidian-200 text-zinc-900 dark:text-ivory placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border-zinc-300 dark:border-zinc-700"}`}
              />
            </div>
          </div>

          <div>
            <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${embedded ? "text-zinc-300" : "text-zinc-700 dark:text-zinc-300"}`}>
              {lang === "hi" ? "आधार नंबर (12 अंक)" : "Aadhaar Number (12 Digits)"}
            </label>
            <div className="relative">
              <CreditCard className="w-4 h-4 text-zinc-500 dark:text-zinc-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                inputMode="numeric"
                maxLength={14}
                value={aadhaarNumber}
                onChange={(e) => setAadhaarNumber(e.target.value)}
                placeholder="1234 5678 9012"
                className={`w-full pl-10 pr-3.5 py-2.5 rounded-xl border text-sm font-mono focus:border-gold focus:outline-none ${embedded ? "bg-obsidian-200 border-zinc-700 text-ivory placeholder:text-zinc-500" : "bg-white dark:bg-obsidian-200 text-zinc-900 dark:text-ivory placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border-zinc-300 dark:border-zinc-700"}`}
              />
            </div>
          </div>

          <div>
            <label className={`block text-xs font-semibold uppercase tracking-wider mb-1.5 ${embedded ? "text-zinc-300" : "text-zinc-700 dark:text-zinc-300"}`}>
              {lang === "hi" ? "शहर (वैकल्पिक)" : "City (Optional)"}
            </label>
            <input
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g. Jaipur / Mumbai"
              className={`w-full px-3.5 py-2.5 rounded-xl border text-sm focus:border-gold focus:outline-none ${embedded ? "bg-obsidian-200 border-zinc-700 text-ivory placeholder:text-zinc-500" : "bg-white dark:bg-obsidian-200 text-zinc-900 dark:text-ivory placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border-zinc-300 dark:border-zinc-700"}`}
            />
          </div>

          {errorMsg && (
            <p className="sm:col-span-2 text-xs text-rose-400 bg-rose-500/10 border border-rose-500/30 rounded-lg px-3 py-2">
              {errorMsg}
            </p>
          )}

          {successMsg && (
            <div className="sm:col-span-2 text-xs text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 rounded-xl px-4 py-3 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="sm:col-span-2 py-3.5 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm sm:text-base shadow-lg shadow-gold/20 hover:brightness-105 flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
            <span>
              {lang === "hi"
                ? "एजेंट आवेदन सबमिट करें"
                : "Submit Agent Partner Application"}
            </span>
          </button>

          <p className="sm:col-span-2 text-[11px] text-center text-zinc-500 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5 text-gold" />
            <span>
              Your Aadhaar is masked &amp; SHA-256 encrypted for partner KYC verification only.
            </span>
          </p>
        </form>
      </div>
    </div>
  );
}
