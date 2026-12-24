"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  EyeOff,
  KeyRound,
  Laptop,
  Loader2,
  Lock,
  LogOut,
  Moon,
  PlayCircle,
  Rocket,
  ShieldCheck,
  Sun,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { DemoBriefingPlayer } from "./DemoBriefingPlayer";
import { AgentPartnerForm } from "./AgentPartnerForm";
import { BookFlipReader } from "./BookFlipReader";
import { BOOK_PREVIEW_PAGES } from "@/lib/book-preview-pages";
import type {
  BookLangCode,
  BookPageData,
  BuiltInBookLang,
} from "@/lib/book-content-types";
import { formatInr } from "@/lib/pricing";

const BUILTIN_BOOK_LANGS = new Set<BuiltInBookLang>([
  "hi",
  "en",
  "hinglish",
  "mr",
  "gu",
]);

interface BonusVideo {
  index: number;
  videoId: string;
  kind?: "video" | "iframe" | "demo";
  embedUrl: string;
  signed: boolean;
  provider?: "cloudinary" | "bunny" | "local" | "demo";
}

interface ReaderManifest {
  isPreview?: boolean;
  freePreviewPages?: number;
  productTitle: string;
  productSubtitle?: string;
  orderNumber: string;
  watermarkText: string;
  totalPages: number;
  lastPage: number;
  mode: "book" | "pdf" | "images";
  streamToken: string;
  tokenTtlSeconds: number;
  activeSessionsCount: number;
  maxDevices: number;
  bonusVideos: BonusVideo[];
  enableStartWorkingModule: boolean;
  agentFormSubmitted?: boolean;
  hasPassword?: boolean;
  userEmail?: string;
  priceInr?: number;
}

export function SecureReader({ previewMode = false }: { previewMode?: boolean }) {
  const router = useRouter();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfDocRef = useRef<any>(null);

  const [manifest, setManifest] = useState<ReaderManifest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [numPages, setNumPages] = useState(1);
  const [zoom, setZoom] = useState(1.0);
  const [readerTheme, setReaderTheme] = useState<"dark" | "light">("dark");
  const [renderingPage, setRenderingPage] = useState(false);
  const [obscured, setObscured] = useState(false);
  const [activeTab, setActiveTab] = useState<
    "book" | "videos" | "agent" | "action"
  >("book");
  const [revokingOthers, setRevokingOthers] = useState(false);
  const [pwdModalOpen, setPwdModalOpen] = useState(false);
  const [agentPopupOpen, setAgentPopupOpen] = useState(false);
  const [agentSubmitted, setAgentSubmitted] = useState(false);
  const [agentToast, setAgentToast] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [pwdStatus, setPwdStatus] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);
  const [bookLang, setBookLang] = useState<BookLangCode>("hi");
  const [bookPagesCache, setBookPagesCache] = useState<
    Record<string, Record<number, BookPageData>>
  >({});
  const [loadingBookPage, setLoadingBookPage] = useState(false);

  const freeLimit = manifest?.freePreviewPages || 3;
  const isLockedPreviewPage = Boolean(manifest?.isPreview && currentPage > freeLimit);

  const stampWatermarkOnCanvas = useCallback(
    (ctx: CanvasRenderingContext2D, width: number, height: number, text: string) => {
      ctx.save();
      ctx.globalAlpha = 0.13;
      ctx.fillStyle = "#9E7E1E";
      ctx.font = "bold 16px sans-serif";
      ctx.translate(width / 2, height / 2);
      ctx.rotate((-32 * Math.PI) / 180);

      for (let y = -height; y <= height; y += 170) {
        for (let x = -width; x <= width; x += 360) {
          ctx.fillText(text, x, y);
        }
      }
      ctx.restore();
    },
    []
  );

  useEffect(() => {
    let cancelled = false;

    async function init() {
      setError("");
      setLoading(true);
      try {
        if (typeof window !== "undefined") {
          const savedLang = localStorage.getItem("novexabooks_reader_lang");
          if (savedLang) setBookLang(savedLang as BookLangCode);
        }
        const url = previewMode
          ? "/api/reader/manifest?preview=1"
          : "/api/reader/manifest";
        const res = await fetch(url, { cache: "no-store" });
        if (!res.ok) {
          setError("Your reading session expired or was revoked.");
          setLoading(false);
          return;
        }
        const data = (await res.json()) as ReaderManifest;
        if (cancelled) return;

        const maxPages = data.totalPages || 16;
        setManifest(data);
        setNumPages(maxPages);
        if (
          data.agentFormSubmitted ||
          (typeof window !== "undefined" &&
            (localStorage.getItem("novexabooks_agent_submitted") === "1" ||
              document.cookie.includes("novexabooks_agent_submitted=1")))
        ) {
          setAgentSubmitted(true);
        }
        setCurrentPage(
          data.isPreview ? 1 : Math.min(Math.max(1, data.lastPage || 1), maxPages)
        );

        if (data.mode !== "book" && typeof window !== "undefined") {
          if (window.innerWidth < 400) {
            setZoom(0.48);
          } else if (window.innerWidth < 640) {
            setZoom(0.58);
          }
        }

        if (data.mode === "pdf") {
          const [pdfjs, docRes] = await Promise.all([
            import("pdfjs-dist"),
            fetch(
              `/api/reader/document?token=${encodeURIComponent(data.streamToken)}`,
              { cache: "no-store" }
            ),
          ]);
          pdfjs.GlobalWorkerOptions.workerSrc = "/api/reader/worker";
          if (!docRes.ok) {
            throw new Error("Could not stream encrypted document");
          }
          const arrayBuf = await docRes.arrayBuffer();
          const loadingTask = pdfjs.getDocument({ data: arrayBuf });
          const pdf = await loadingTask.promise;
          if (cancelled) return;
          pdfDocRef.current = pdf;
          if (!data.isPreview) {
            setNumPages(pdf.numPages);
            if (data.lastPage > pdf.numPages) setCurrentPage(1);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Failed to open secure reader"
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    init();
    return () => {
      cancelled = true;
    };
  }, [previewMode]);

  useEffect(() => {
    if (
      !manifest ||
      manifest.mode === "book" ||
      activeTab !== "book" ||
      loading ||
      isLockedPreviewPage
    ) {
      return;
    }
    let cancelled = false;

    async function renderPage() {
      const canvas = canvasRef.current;
      if (!canvas || !manifest) return;
      setRenderingPage(true);

      try {
        const dprCap = window.innerWidth < 640 ? 1.75 : 2;
        const dpr = Math.min(window.devicePixelRatio || 1, dprCap);

        if (manifest.mode === "pdf" && pdfDocRef.current) {
          const page = await pdfDocRef.current.getPage(currentPage);
          if (cancelled) return;

          const baseViewport = page.getViewport({ scale: zoom });
          canvas.width = Math.floor(baseViewport.width * dpr);
          canvas.height = Math.floor(baseViewport.height * dpr);
          canvas.style.width = `${Math.floor(baseViewport.width)}px`;
          canvas.style.height = `${Math.floor(baseViewport.height)}px`;

          const ctx = canvas.getContext("2d");
          if (!ctx) return;
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

          await page.render({ canvasContext: ctx, viewport: baseViewport })
            .promise;

          if (!cancelled) {
            stampWatermarkOnCanvas(
              ctx,
              baseViewport.width,
              baseViewport.height,
              manifest.watermarkText
            );
          }
        } else if (manifest.mode === "images") {
          const imgRes = await fetch(
            `/api/reader/page/${currentPage}?token=${encodeURIComponent(
              manifest.streamToken
            )}`,
            { cache: "no-store" }
          );
          if (!imgRes.ok) throw new Error("Page stream failed");
          const blob = await imgRes.blob();
          const bitmap = await createImageBitmap(blob);
          if (cancelled) return;

          const w = Math.floor(bitmap.width * zoom);
          const h = Math.floor(bitmap.height * zoom);
          canvas.width = Math.floor(w * dpr);
          canvas.height = Math.floor(h * dpr);
          canvas.style.width = `${w}px`;
          canvas.style.height = `${h}px`;

          const ctx = canvas.getContext("2d");
          if (!ctx) return;
          ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
          ctx.drawImage(bitmap, 0, 0, w, h);
          bitmap.close();
          stampWatermarkOnCanvas(ctx, w, h, manifest.watermarkText);
        }
      } catch (err) {
        console.error("Render error:", err);
      } finally {
        if (!cancelled) setRenderingPage(false);
      }
    }

    renderPage();
    return () => {
      cancelled = true;
    };
  }, [
    manifest,
    currentPage,
    zoom,
    activeTab,
    loading,
    isLockedPreviewPage,
    stampWatermarkOnCanvas,
  ]);

  function handleChangeBookLang(next: BookLangCode) {
    setBookLang(next);
    if (typeof window !== "undefined") {
      localStorage.setItem("novexabooks_reader_lang", next);
    }
  }

  // Fetch interactive book pages cleanly for paid reader or translated regional languages
  useEffect(() => {
    if (!manifest || manifest.mode !== "book" || loading || isLockedPreviewPage) {
      return;
    }
    const isBuiltIn = BUILTIN_BOOK_LANGS.has(bookLang as BuiltInBookLang);
    if (isBuiltIn && manifest.isPreview && currentPage <= freeLimit) {
      return;
    }
    const cachedForLang = bookPagesCache[bookLang];
    if (cachedForLang?.[currentPage]) {
      return;
    }

    let cancelled = false;
    setLoadingBookPage(true);

    const apiUrl = isBuiltIn
      ? `/api/reader/pages?token=${encodeURIComponent(
          manifest.streamToken
        )}&lang=${encodeURIComponent(bookLang)}`
      : `/api/reader/pages?token=${encodeURIComponent(
          manifest.streamToken
        )}&lang=${encodeURIComponent(bookLang)}&page=${currentPage}`;

    fetch(apiUrl, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (cancelled || !data?.pages) return;
        const pageMap: Record<number, BookPageData> = {};
        for (const pg of data.pages as BookPageData[]) {
          pageMap[pg.pageNumber] = pg;
        }
        setBookPagesCache((prev) => ({
          ...prev,
          [bookLang]: {
            ...(prev[bookLang] || {}),
            ...pageMap,
          },
        }));
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingBookPage(false);
      });

    return () => {
      cancelled = true;
    };
  }, [
    manifest,
    loading,
    isLockedPreviewPage,
    bookLang,
    currentPage,
    freeLimit,
    bookPagesCache,
  ]);

  useEffect(() => {
    if (!manifest || loading || manifest.isPreview) return;
    const timer = setTimeout(() => {
      fetch("/api/reader/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lastPage: currentPage }),
      }).catch(() => {});
    }, 450);
    return () => clearTimeout(timer);
  }, [currentPage, manifest, loading]);

  // Show Account Sign-Up / Set Password popup after buying when returning/opening /read without a password
  useEffect(() => {
    if (!manifest || loading || manifest.isPreview || manifest.hasPassword) return;
    if (typeof window === "undefined") return;
    if (sessionStorage.getItem("novexabooks_pwd_popup_seen") === "1") return;

    const timer = setTimeout(() => {
      sessionStorage.setItem("novexabooks_pwd_popup_seen", "1");
      setPwdModalOpen(true);
    }, 900);
    return () => clearTimeout(timer);
  }, [manifest, loading]);

  // Show Agent Partner onboarding popup while a paid buyer views the unlocked book
  useEffect(() => {
    if (
      !manifest ||
      loading ||
      manifest.isPreview ||
      agentSubmitted ||
      activeTab !== "book" ||
      pwdModalOpen
    ) {
      return;
    }
    if (currentPage < 1) return;
    if (typeof window === "undefined") return;
    if (
      sessionStorage.getItem("novexabooks_agent_popup_seen") === "1" ||
      localStorage.getItem("novexabooks_agent_submitted") === "1" ||
      document.cookie.includes("novexabooks_agent_submitted=1")
    ) {
      return;
    }

    const timer = setTimeout(() => {
      setAgentPopupOpen(true);
    }, 1200);
    return () => clearTimeout(timer);
  }, [currentPage, manifest, loading, activeTab, pwdModalOpen, agentSubmitted]);

  function handleAgentFormCompleted() {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("novexabooks_agent_popup_seen", "1");
      localStorage.setItem("novexabooks_agent_submitted", "1");
    }
    setAgentSubmitted(true);
    setAgentPopupOpen(false);
    setActiveTab((prev) => (prev === "agent" ? "book" : prev));
    setAgentToast(
      "Agent application submitted! Our partner onboarding team will contact you shortly."
    );
    setTimeout(() => setAgentToast(""), 4500);
  }

  function dismissAgentPopup() {
    if (typeof window !== "undefined") {
      sessionStorage.setItem("novexabooks_agent_popup_seen", "1");
    }
    setAgentPopupOpen(false);
  }

  useEffect(() => {
    const clearClipBestEffort = () => {
      try {
        if (navigator.clipboard && window.isSecureContext) {
          navigator.clipboard.writeText("").catch(() => {});
        }
      } catch {}
    };

    const triggerBlackout = (wipeClipboard = false) => {
      setObscured(true);
      if (wipeClipboard) clearClipBestEffort();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const k = e.key.toLowerCase();
      if (
        e.key === "PrintScreen" ||
        e.key === "Meta" ||
        e.key === "OS" ||
        (e.shiftKey && (e.metaKey || e.ctrlKey) && ["s", "3", "4", "5"].includes(k))
      ) {
        e.preventDefault();
        triggerBlackout(true);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && ["s", "p", "u", "c", "a"].includes(k)) {
        e.preventDefault();
        if (k === "p" || k === "s") triggerBlackout(true);
      }
      if (
        e.key === "F12" ||
        (e.ctrlKey && e.shiftKey && ["i", "j", "c"].includes(k))
      ) {
        e.preventDefault();
        triggerBlackout(false);
      }
      if (manifest?.mode !== "book") {
        if (k === "arrowright") {
          setCurrentPage((p) => Math.min(numPages, p + 1));
        } else if (k === "arrowleft") {
          setCurrentPage((p) => Math.max(1, p - 1));
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "PrintScreen") {
        triggerBlackout(true);
      }
    };

    const onVisibility = () => {
      if (document.hidden) triggerBlackout(false);
    };
    const onBlur = () => triggerBlackout(false);
    const onBeforePrint = () => triggerBlackout(true);
    const onCopy = (e: ClipboardEvent) => {
      e.preventDefault();
      triggerBlackout(true);
    };
    const onResize = () => {
      if (window.innerWidth < 768) return;
      const widthDiff = Math.abs(window.outerWidth - window.innerWidth);
      const heightDiff = Math.abs(window.outerHeight - window.innerHeight);
      if (widthDiff > 260 || heightDiff > 260) {
        triggerBlackout(false);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("keyup", onKeyUp);
    window.addEventListener("beforeprint", onBeforePrint);
    document.addEventListener("copy", onCopy);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("beforeprint", onBeforePrint);
      document.removeEventListener("copy", onCopy);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("resize", onResize);
    };
  }, [numPages]);

  async function revokeOtherDevices() {
    setRevokingOthers(true);
    try {
      const res = await fetch("/api/reader/sessions/revoke-others", {
        method: "POST",
      });
      if (res.ok && manifest) {
        setManifest({ ...manifest, activeSessionsCount: 1 });
      }
    } finally {
      setRevokingOthers(false);
    }
  }

  async function handleSavePassword(e: React.FormEvent) {
    e.preventDefault();
    setPwdStatus("Saving...");
    try {
      const res = await fetch("/api/auth/set-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password: newPassword }),
      });
      const data = await res.json();
      if (!res.ok) {
        setPwdStatus(data.error || "Failed to save password");
        return;
      }
      setPwdStatus(
        data.emailWarning
          ? `Password saved! (${data.emailWarning})`
          : "Password saved & confirmation sent to your email!"
      );
      setNewPassword("");
      if (manifest) setManifest({ ...manifest, hasPassword: true });
      setTimeout(() => {
        setPwdModalOpen(false);
        setPwdStatus("");
      }, data.emailWarning ? 4000 : 1800);
    } catch {
      setPwdStatus("Network error.");
    }
  }

  async function handleLogout() {
    setLoggingOut(true);
    try {
      await fetch("/api/auth/logout", { method: "POST", keepalive: true });
    } catch {}
    router.replace("/access");
    router.refresh();
  }

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-obsidian text-ivory">
        <Loader2 className="w-8 h-8 text-gold animate-spin" />
        <p className="text-sm text-zinc-400">Loading Novexabooks Secure Reader...</p>
      </div>
    );
  }

  if (error || !manifest) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-obsidian text-ivory">
        <div className="max-w-md rounded-2xl bg-obsidian-100 text-ivory p-8 border border-gold/30 text-center space-y-4 shadow-2xl">
          <h1 className="font-display text-2xl font-bold text-ivory">
            Unable to Open Reader
          </h1>
          <p className="text-sm text-zinc-300">
            {error || "Please sign in or request a new magic reading link."}
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Link
              href="/access"
              className="px-6 py-3 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm"
            >
              Sign In / Access Book
            </Link>
            <Link
              href="/read?preview=1"
              className="px-6 py-3 rounded-xl border border-gold/40 text-gold font-semibold text-sm"
            >
              Read 3 Pages Free
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      className={`no-print-reader select-none min-h-screen flex flex-col overflow-x-hidden transition-colors ${
        readerTheme === "dark"
          ? "dark bg-obsidian text-ivory"
          : "bg-ivory text-obsidian-900"
      }`}
    >
      {/* Top Reader Toolbar */}
      <header className="sticky top-0 z-30 border-b border-gold/25 backdrop-blur-md bg-obsidian-100/95 text-ivory px-2.5 sm:px-4 py-2.5 sm:py-3">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Link href="/" className="shrink-0">
              <Image
                src="/images/novexabooks-logo.svg"
                alt="NOVEXABOOKS"
                width={145}
                height={30}
                className="h-6 sm:h-7 w-auto object-contain"
              />
            </Link>
            <span className="text-zinc-500 hidden sm:inline">/</span>
            <div className="min-w-0">
              <h1 className="text-xs sm:text-sm font-bold leading-tight truncate max-w-[165px] sm:max-w-none">
                {manifest.productTitle}
              </h1>
              <p className="text-[10px] sm:text-[11px] text-zinc-300 truncate">
                {manifest.isPreview
                  ? `Free Preview (${freeLimit} of ${numPages} Pages Open)`
                  : `Order #${manifest.orderNumber} • Full ${numPages}-Page Edition`}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("book")}
              className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold ${
                activeTab === "book"
                  ? "bg-gold text-obsidian-900"
                  : "border border-zinc-700 text-zinc-200"
              }`}
            >
              E-Book
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("videos")}
              className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold flex items-center gap-1 ${
                activeTab === "videos"
                  ? "bg-gold text-obsidian-900"
                  : "border border-zinc-700 text-zinc-200"
              }`}
            >
              {manifest.isPreview ? (
                <Lock className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              ) : (
                <PlayCircle className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              )}
              <span>Videos</span>
            </button>
            {!manifest.isPreview && !agentSubmitted && (
              <button
                type="button"
                onClick={() => setActiveTab("agent")}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold flex items-center gap-1 ${
                  activeTab === "agent"
                    ? "bg-gold text-obsidian-900"
                    : "border border-gold/45 text-gold"
                }`}
              >
                <BadgeCheck className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                <span>Agent</span>
              </button>
            )}
            {manifest.enableStartWorkingModule && !manifest.isPreview && (
              <button
                type="button"
                onClick={() => setActiveTab("action")}
                className={`px-2.5 sm:px-3 py-1.5 rounded-lg text-[11px] sm:text-xs font-semibold flex items-center gap-1 ${
                  activeTab === "action"
                    ? "bg-gold text-obsidian-900"
                    : "border border-zinc-700 text-zinc-200"
                }`}
              >
                <Rocket className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
                <span>Action Plan</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            {!manifest.isPreview && (
              <>
                <div className="hidden lg:flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-lg bg-obsidian-200 border border-zinc-800 text-zinc-300">
                  <Laptop className="w-3.5 h-3.5 text-gold" />
                  <span>
                    {manifest.activeSessionsCount}/{manifest.maxDevices} Devices
                  </span>
                  {manifest.activeSessionsCount > 1 && (
                    <button
                      type="button"
                      onClick={revokeOtherDevices}
                      disabled={revokingOthers}
                      title="Sign out other devices"
                      className="ml-1 text-gold hover:underline flex items-center gap-0.5"
                    >
                      <LogOut className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => setPwdModalOpen(true)}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-gold/35 text-gold text-xs font-semibold hover:bg-gold/10"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">
                    {manifest.hasPassword ? "Change Password" : "Set Password"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleLogout}
                  disabled={loggingOut}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-rose-500/35 text-rose-400 text-xs font-semibold hover:bg-rose-500/10"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Log Out</span>
                </button>
              </>
            )}

            {manifest.isPreview && (
              <Link
                href="/checkout"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gold-gradient text-obsidian-900 font-bold text-xs"
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Unlock All {numPages} Pages</span>
              </Link>
            )}

            {activeTab === "book" && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setZoom((z) => Math.max(0.4, Number((z - 0.15).toFixed(2))))
                  }
                  aria-label="Zoom out"
                  className="p-1.5 sm:p-2 rounded-lg border border-zinc-700 hover:border-gold"
                >
                  <ZoomOut className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                </button>
                <span className="text-xs font-mono w-10 text-center hidden sm:inline">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setZoom((z) => Math.min(1.9, Number((z + 0.15).toFixed(2))))
                  }
                  aria-label="Zoom in"
                  className="p-2 rounded-lg border border-zinc-700 hover:border-gold"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() =>
                setReaderTheme((t) => (t === "dark" ? "light" : "dark"))
              }
              aria-label="Toggle reader theme"
              className="p-2 rounded-lg border border-zinc-700 hover:border-gold"
            >
              {readerTheme === "dark" ? (
                <Sun className="w-4 h-4 text-gold" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      {!manifest.isPreview && !manifest.hasPassword && (
        <div className="bg-gold/10 border-b border-gold/25 px-4 py-2.5 text-center text-xs flex flex-wrap items-center justify-center gap-3">
          <span>
            Set a password for <strong>{manifest.userEmail}</strong> so you can
            log back in anytime after logging out.
          </span>
          <button
            type="button"
            onClick={() => setPwdModalOpen(true)}
            className="px-3 py-1 rounded-lg bg-gold text-obsidian-900 font-bold text-xs"
          >
            Set Password Now
          </button>
        </div>
      )}

      <main className="flex-1 flex flex-col items-center py-6 sm:py-8 px-3 sm:px-4 relative">
        {activeTab === "book" && (
          <>
            {manifest.mode === "book" ? (
              <BookFlipReader
                currentPage={currentPage}
                totalPages={numPages}
                freeLimit={freeLimit}
                isPreview={Boolean(manifest.isPreview)}
                pageData={
                  bookPagesCache[bookLang]?.[currentPage] ||
                  (BUILTIN_BOOK_LANGS.has(bookLang as BuiltInBookLang) &&
                  currentPage <= freeLimit
                    ? (BOOK_PREVIEW_PAGES[bookLang as BuiltInBookLang] ||
                        BOOK_PREVIEW_PAGES.hi)[currentPage - 1] || null
                    : null)
                }
                bookLang={bookLang}
                onChangeLang={handleChangeBookLang}
                onPageChange={(p) =>
                  setCurrentPage(Math.max(1, Math.min(numPages, p)))
                }
                watermarkText={manifest.watermarkText}
                priceInr={manifest.priceInr || 159}
                zoom={zoom}
                paperTheme={readerTheme}
                loadingPage={loadingBookPage}
                obscured={obscured}
                onResumeObscured={() => setObscured(false)}
              />
            ) : (
              <>
                {isLockedPreviewPage ? (
                  <div className="w-full max-w-xl glass-card rounded-3xl p-8 sm:p-10 border border-gold/40 text-center space-y-5 my-8 shadow-2xl">
                    <div className="w-14 h-14 rounded-2xl bg-gold/15 border border-gold/35 flex items-center justify-center mx-auto">
                      <Lock className="w-7 h-7 text-gold" />
                    </div>
                    <span className="text-xs font-bold tracking-[0.2em] uppercase text-gold block">
                      PREMIUM SUBSCRIPTION REQUIRED
                    </span>
                    <h2 className="font-display text-3xl font-bold">
                      You&apos;ve Reached Page {currentPage} of {numPages}
                    </h2>
                    <p className="text-sm text-zinc-400 leading-relaxed">
                      Pages 1 to {freeLimit} are included in the free preview.
                      Subscribe &amp; unlock all {numPages} pages plus the complete
                      private Video Vault—readable online with zero downloads.
                    </p>
                    <div className="flex flex-col sm:flex-row gap-3 pt-2">
                      <Link
                        href="/checkout"
                        className="flex-1 py-3.5 px-6 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm shadow-xl shadow-gold/20"
                      >
                        Detail Bhare and Pay Kare • ₹{formatInr(manifest.priceInr || 159)}
                      </Link>
                      <Link
                        href="/access"
                        className="py-3.5 px-5 rounded-xl border border-gold/35 text-gold font-semibold text-sm hover:bg-gold/10"
                      >
                        Already Purchased? Sign In
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="relative overflow-auto max-w-full rounded-xl shadow-2xl border border-gold/25 bg-obsidian">
                    <canvas
                      ref={canvasRef}
                      onDragStart={(e) => e.preventDefault()}
                      onContextMenu={(e) => e.preventDefault()}
                      className={`block bg-white transition-opacity duration-100 ${
                        obscured ? "opacity-0 invisible" : "opacity-100"
                      }`}
                    />

                    {renderingPage && !obscured && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                        <Loader2 className="w-6 h-6 text-gold animate-spin" />
                      </div>
                    )}

                    {obscured && (
                      <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-obsidian text-ivory">
                        <EyeOff className="w-8 h-8 text-gold mb-2" />
                        <p className="font-display text-xl font-bold">
                          Screenshot &amp; Capture Blocked
                        </p>
                        <p className="text-xs text-zinc-400 mt-1 max-w-xs">
                          Screen hidden automatically on screenshot shortcuts, window
                          focus loss, or DevTools activity. Tap below to resume.
                        </p>
                        <button
                          type="button"
                          onClick={() => setObscured(false)}
                          className="mt-4 px-4 py-2 rounded-lg bg-gold text-obsidian-900 font-bold text-xs"
                        >
                          Resume Reading
                        </button>
                      </div>
                    )}
                  </div>
                )}

                {/* Pagination Footer */}
                <div className="mt-6 flex items-center gap-4 glass-card px-5 py-2.5 rounded-2xl border border-gold/25">
                  <button
                    type="button"
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="p-2 rounded-lg hover:bg-gold/10 disabled:opacity-35"
                    aria-label="Previous Page"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                  <div className="text-xs sm:text-sm font-medium">
                    Page{" "}
                    <span className="font-mono font-bold text-gold">
                      {currentPage}
                    </span>{" "}
                    of {numPages}
                    {manifest.isPreview && (
                      <span className="ml-2 text-[11px] text-zinc-400">
                        ({freeLimit} Free)
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={currentPage >= numPages}
                    onClick={() => setCurrentPage((p) => Math.min(numPages, p + 1))}
                    className="p-2 rounded-lg hover:bg-gold/10 disabled:opacity-35"
                    aria-label="Next Page"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </>
            )}

            <p className="mt-4 text-[11px] text-zinc-600 dark:text-zinc-400 flex items-center justify-center text-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-gold shrink-0" />
              <span>{manifest.watermarkText} • In-Browser Only (No Download)</span>
            </p>

            {/* Scrollable Agent Onboarding Form right below paid PDF (disappears once submitted) */}
            {!manifest.isPreview && !agentSubmitted && (
              <div
                id="reader-agent-form"
                className="dark w-full max-w-3xl mt-10 glass-card bg-obsidian-100 text-ivory rounded-2xl sm:rounded-3xl p-4 sm:p-8 border border-gold/35 shadow-2xl"
              >
                <AgentPartnerForm
                  embedded
                  onSuccess={handleAgentFormCompleted}
                />
              </div>
            )}
          </>
        )}

        {activeTab === "videos" && (
          <div className="w-full max-w-4xl space-y-6">
            {manifest.isPreview ? (
              <div className="glass-card rounded-3xl p-8 border border-gold/35 text-center space-y-4">
                <Lock className="w-10 h-10 text-gold mx-auto" />
                <h2 className="font-display text-2xl font-bold">
                  Bonus Videos Require Premium Subscription
                </h2>
                <p className="text-sm text-zinc-400 max-w-md mx-auto">
                  Unlock the full {numPages}-page Novexabooks Playbook and private Bonus
                  Video Vault in one instant UPI/Card checkout.
                </p>
                <Link
                  href="/checkout"
                  className="inline-block px-6 py-3 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm"
                >
                  Unlock Full Edition • ₹{formatInr(manifest.priceInr || 159)}
                </Link>
              </div>
            ) : (
              <>
                <div className="space-y-1">
                  <p className="text-xs font-bold uppercase tracking-widest text-gold">
                    BUYER VIDEO VAULT
                  </p>
                  <h2 className="font-display text-3xl font-bold">
                    Bonus Implementation Briefings
                  </h2>
                </div>

                {manifest.bonusVideos.length > 0 ? (
                  <div className="grid grid-cols-1 gap-6">
                    {manifest.bonusVideos.map((vid) => (
                      <div
                        key={vid.videoId}
                        className="glass-card rounded-2xl p-3 border border-gold/25 space-y-2"
                      >
                        <p className="text-xs font-semibold text-gold px-2">
                          Paid Bonus Training #{vid.index} •{" "}
                          {vid.provider === "demo"
                            ? "Demo Video Briefing"
                            : vid.provider === "local"
                              ? "Uploaded Video Stream"
                              : vid.provider === "cloudinary"
                                ? "Exclusive Member Video (Unlocked with Book)"
                                : "Signed Bunny Stream"}
                        </p>
                        <div className="aspect-video rounded-xl overflow-hidden bg-black">
                          {vid.kind === "demo" ? (
                            <DemoBriefingPlayer videoRefKey={vid.embedUrl} />
                          ) : vid.kind === "video" ? (
                            <video
                              src={vid.embedUrl}
                              controls
                              playsInline
                              controlsList="nodownload"
                              disablePictureInPicture
                              className="w-full h-full object-contain"
                            />
                          ) : (
                            <iframe
                              src={vid.embedUrl}
                              className="w-full h-full border-0"
                              allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
                              allowFullScreen
                              title={`Bonus Video ${vid.index}`}
                            />
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="glass-card rounded-2xl p-8 border border-gold/25 text-center space-y-2">
                    <PlayCircle className="w-10 h-10 text-gold mx-auto" />
                    <p className="font-semibold">
                      Bonus Video Vault Ready
                    </p>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {activeTab === "agent" && !manifest.isPreview && !agentSubmitted && (
          <div className="dark w-full max-w-3xl glass-card bg-obsidian-100 text-ivory rounded-3xl p-6 sm:p-10 border border-gold/35 shadow-2xl">
            <AgentPartnerForm
              embedded
              onSuccess={handleAgentFormCompleted}
            />
          </div>
        )}

        {activeTab === "action" && manifest.enableStartWorkingModule && (
          <div className="w-full max-w-3xl glass-card rounded-2xl p-8 border border-gold/30 space-y-4">
            <span className="text-xs font-bold uppercase tracking-widest text-gold">
              START WORKING • ACTION PLAN
            </span>
            <h2 className="font-display text-3xl font-bold">
              30-Day Execution Sprint Tracker
            </h2>
            <ul className="space-y-3 text-sm">
              {[
                "Week 1: Audit your highest-leverage skill & define a ₹25k+ pilot offer",
                "Week 2: Publish 5 proof-of-work case teardowns & build landing page",
                "Week 3: Conduct 20 targeted founder outreaches & close 3 pilot buyers",
                "Week 4: Productize repeatable SOPs & sweep 50% profit to capital reserve",
              ].map((step) => (
                <li
                  key={step}
                  className="p-3.5 rounded-xl bg-obsidian-200/70 border border-zinc-800"
                >
                  {step}
                </li>
              ))}
            </ul>
          </div>
        )}
      </main>

      {/* SET / UPDATE PASSWORD MODAL */}
      {pwdModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
        >
          <div className="relative w-full max-w-md glass-card bg-obsidian-100 text-ivory rounded-2xl p-6 border border-gold/35 space-y-4">
            <button
              type="button"
              onClick={() => setPwdModalOpen(false)}
              className="absolute top-4 right-4 text-zinc-400 hover:text-gold"
            >
              <X className="w-5 h-5" />
            </button>
            <h3 className="font-display text-2xl font-bold">
              {manifest.hasPassword
                ? "Update Account Password"
                : "Complete Your Reader Sign-Up (Set Password)"}
            </h3>
            <p className="text-xs text-zinc-400">
              Account: <strong>{manifest.userEmail}</strong>. Set your password
              once so whenever you return to read later, you can sign right back
              in with your Email &amp; Password.
            </p>
            <form onSubmit={handleSavePassword} className="space-y-3">
              <input
                type="password"
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Choose a password (min 6 chars)"
                className="w-full px-3.5 py-2.5 rounded-xl bg-obsidian-200 text-ivory placeholder:text-zinc-500 border border-zinc-800 text-sm focus:border-gold focus:outline-none"
              />
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm"
              >
                Save Password
              </button>
              {pwdStatus && (
                <p className="text-xs text-gold text-center">{pwdStatus}</p>
              )}
            </form>
          </div>
        </div>
      )}

      {/* PAID BUYER AGENT PARTNER POPUP (disappears permanently once submitted) */}
      {agentPopupOpen && manifest && !manifest.isPreview && !agentSubmitted && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Partner & Insurance Agent Onboarding"
          className="fixed inset-0 z-50 flex items-start sm:items-center justify-center p-3 sm:p-4 bg-black/80 backdrop-blur-sm overflow-y-auto"
        >
          <div className="dark relative w-full max-w-2xl my-auto glass-card bg-obsidian-100 text-ivory rounded-2xl sm:rounded-3xl p-4 sm:p-8 border border-gold/40 shadow-2xl">
            <button
              type="button"
              onClick={dismissAgentPopup}
              aria-label="Close agent form"
              className="absolute top-4 right-4 p-2 rounded-lg text-zinc-400 hover:text-gold"
            >
              <X className="w-5 h-5" />
            </button>
            <AgentPartnerForm
              embedded
              onSuccess={handleAgentFormCompleted}
            />
            <button
              type="button"
              onClick={dismissAgentPopup}
              className="mt-4 w-full py-2 text-xs text-zinc-400 hover:text-gold"
            >
              Continue Reading Book →
            </button>
          </div>
        </div>
      )}

      {agentToast && (
        <div className="fixed bottom-4 right-4 left-4 sm:left-auto z-50 px-4 py-3 rounded-xl bg-emerald-600 text-white font-semibold text-xs sm:text-sm shadow-2xl">
          {agentToast}
        </div>
      )}
    </div>
  );
}
