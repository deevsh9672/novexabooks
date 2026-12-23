"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { CheckCircle2, Mail } from "lucide-react";
import { brandConfig } from "@/config/brand";

interface FooterProps {
  brandName: string;
  socialLinks?: {
    instagram?: string;
    youtube?: string;
    twitter?: string;
    linkedin?: string;
  };
}

export function Footer({ brandName, socialLinks }: FooterProps) {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "done" | "error">("idle");
  const [msg, setMsg] = useState("");

  async function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus("loading");
    try {
      const res = await fetch("/api/subscribers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, source: "footer" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatus("error");
        setMsg(data.error || "Could not subscribe.");
        return;
      }
      setStatus("done");
      setMsg("Subscribed! Check your inbox for your insider coupon.");
      setEmail("");
    } catch {
      setStatus("error");
      setMsg("Network error. Try again.");
    }
  }

  return (
    <footer className="border-t border-zinc-200 dark:border-gold/15 bg-ivory-muted dark:bg-obsidian-900 text-zinc-900 dark:text-ivory pt-14 pb-24 md:pb-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-10 pb-12 border-b border-zinc-300/70 dark:border-zinc-800/80">
          <div className="md:col-span-5 space-y-4">
            <Image
              src="/images/novexabooks-logo.svg"
              alt={brandName}
              width={190}
              height={38}
              className="h-9 w-auto object-contain"
            />
            <p className="text-sm text-zinc-700 dark:text-zinc-300 max-w-sm leading-relaxed">
              Independent Indian digital publishing &amp; partner growth platform
              delivering high-leverage wealth e-books and video vaults.
            </p>
            <div className="flex items-center gap-4 text-xs font-semibold text-zinc-700 dark:text-zinc-300">
              {socialLinks?.instagram && (
                <a href={socialLinks.instagram} target="_blank" rel="noreferrer" className="hover:text-gold-dark dark:hover:text-gold">
                  Instagram
                </a>
              )}
              {socialLinks?.youtube && (
                <a href={socialLinks.youtube} target="_blank" rel="noreferrer" className="hover:text-gold-dark dark:hover:text-gold">
                  YouTube
                </a>
              )}
              {socialLinks?.twitter && (
                <a href={socialLinks.twitter} target="_blank" rel="noreferrer" className="hover:text-gold-dark dark:hover:text-gold">
                  X / Twitter
                </a>
              )}
              {socialLinks?.linkedin && (
                <a href={socialLinks.linkedin} target="_blank" rel="noreferrer" className="hover:text-gold-dark dark:hover:text-gold">
                  LinkedIn
                </a>
              )}
            </div>
          </div>

          <div className="md:col-span-3 space-y-3 text-sm">
            <h4 className="font-bold text-xs uppercase tracking-widest text-gold-dark dark:text-gold">
              Navigation
            </h4>
            <ul className="space-y-2 text-zinc-700 dark:text-zinc-300">
              <li><Link href="/read?preview=1" className="hover:text-gold-dark dark:hover:text-gold">Read 3 Pages Free</Link></li>
              <li><Link href="/access" className="hover:text-gold-dark dark:hover:text-gold">Member Login / Access Book</Link></li>
              <li><Link href="/about" className="hover:text-gold-dark dark:hover:text-gold">About</Link></li>
              <li><Link href="/faq" className="hover:text-gold-dark dark:hover:text-gold">FAQ</Link></li>
              <li><Link href="/contact" className="hover:text-gold-dark dark:hover:text-gold">Contact Support</Link></li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-3">
            <h4 className="font-bold text-xs uppercase tracking-widest text-gold-dark dark:text-gold">
              Weekly Asymmetric Notes
            </h4>
            <p className="text-xs text-zinc-700 dark:text-zinc-300 leading-relaxed">
              Get one actionable Indian wealth framework every Sunday + 10% launch privilege code.
            </p>
            <form onSubmit={handleSubscribe} className="flex gap-2">
              <div className="relative flex-1">
                <Mail className="w-4 h-4 text-zinc-500 dark:text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@domain.com"
                  className="w-full pl-9 pr-3 py-2.5 text-sm rounded-lg bg-white dark:bg-obsidian-100 text-zinc-900 dark:text-ivory placeholder:text-zinc-400 dark:placeholder:text-zinc-500 border border-zinc-300 dark:border-zinc-700 focus:border-gold focus:outline-none"
                />
              </div>
              <button
                type="submit"
                disabled={status === "loading"}
                className="px-4 py-2.5 rounded-lg bg-gold-gradient text-obsidian-900 font-bold text-xs uppercase tracking-wider hover:brightness-105 disabled:opacity-60"
              >
                {status === "loading" ? "..." : "Join"}
              </button>
            </form>
            {msg && (
              <p className={`text-xs flex items-center gap-1.5 font-medium ${status === "done" ? "text-emerald-700 dark:text-emerald-400" : "text-rose-700 dark:text-rose-400"}`}>
                {status === "done" && <CheckCircle2 className="w-3.5 h-3.5" />}
                {msg}
              </p>
            )}
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-zinc-700 dark:text-zinc-400">
          <div className="space-y-1 text-center sm:text-left">
            <p className="text-zinc-800 dark:text-zinc-300">
              © {new Date().getFullYear()} {brandName} ({brandConfig.domain}). All rights reserved.
            </p>
            <p>
              Developed by{" "}
              <a
                href="https://bhsoft.solutions"
                target="_blank"
                rel="noopener noreferrer"
                className="text-gold-dark dark:text-gold hover:underline font-semibold"
              >
                BHSoft IT Solutions
              </a>{" "}
              •{" "}
              <a
                href="https://bhsoft.solutions"
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-gold-dark dark:hover:text-gold transition-colors font-medium"
              >
                bhsoft.solutions
              </a>
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-5 font-medium">
            <Link href="/privacy" className="hover:text-gold-dark dark:hover:text-gold">Privacy Policy</Link>
            <Link href="/terms" className="hover:text-gold-dark dark:hover:text-gold">Terms of Use</Link>
            <Link href="/refund-policy" className="hover:text-gold-dark dark:hover:text-gold">Refund Policy</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
