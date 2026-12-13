"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ChevronLeft,
  ChevronRight,
  EyeOff,
  Laptop,
  Loader2,
  Moon,
  PlayCircle,
  Rocket,
  ShieldCheck,
  Sun,
  ZoomIn,
  ZoomOut,
  LogOut,
} from "lucide-react";
import { DemoBriefingPlayer } from "./DemoBriefingPlayer";

interface BonusVideo {
  index: number;
  videoId: string;
  kind?: "video" | "iframe" | "demo";
  embedUrl: string;
  signed: boolean;
  provider?: "cloudinary" | "bunny" | "local" | "demo";
}

interface ReaderManifest {
  productTitle: string;
  productSubtitle?: string;
  orderNumber: string;
  watermarkText: string;
  totalPages: number;
  lastPage: number;
  mode: "pdf" | "images";
  streamToken: string;
  tokenTtlSeconds: number;
  activeSessionsCount: number;
  maxDevices: number;
  bonusVideos: BonusVideo[];
  enableStartWorkingModule: boolean;
}

export function SecureReader() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const pdfDocRef = useRef<any>(null);

  const [manifest, setManifest] = useState<ReaderManifest | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [numPages, setNumPages] = useState(1);
  const [zoom, setZoom] = useState(1.15);
  const [readerTheme, setReaderTheme] = useState<"dark" | "light">("dark");
  const [renderingPage, setRenderingPage] = useState(false);
  const [obscured, setObscured] = useState(false);
  const [activeTab, setActiveTab] = useState<"book" | "videos" | "action">(
    "book"
  );
  const [revokingOthers, setRevokingOthers] = useState(false);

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

  // Load manifest + document
  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        const res = await fetch("/api/reader/manifest", { cache: "no-store" });
        if (!res.ok) {
          setError("Your reading session expired or was revoked.");
          setLoading(false);
          return;
        }
        const data = (await res.json()) as ReaderManifest;
        if (cancelled) return;

        setManifest(data);
        setCurrentPage(data.lastPage || 1);
        setNumPages(data.totalPages || 1);

        if (data.mode === "pdf") {
          const pdfjs = await import("pdfjs-dist");
          pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";

          const docRes = await fetch(
            `/api/reader/document?token=${encodeURIComponent(data.streamToken)}`,
            { cache: "no-store" }
          );
          if (!docRes.ok) {
            throw new Error("Could not stream encrypted document");
          }
          const arrayBuf = await docRes.arrayBuffer();
          const loadingTask = pdfjs.getDocument({ data: arrayBuf });
          const pdf = await loadingTask.promise;
          if (cancelled) return;
          pdfDocRef.current = pdf;
          setNumPages(pdf.numPages);
          if (data.lastPage > pdf.numPages) {
            setCurrentPage(1);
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
  }, []);

  // Render active page onto canvas
  useEffect(() => {
    if (!manifest || activeTab !== "book" || loading) return;
    let cancelled = false;

    async function renderPage() {
      const canvas = canvasRef.current;
      if (!canvas || !manifest) return;
      setRenderingPage(true);

      try {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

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
  }, [manifest, currentPage, zoom, activeTab, loading, stampWatermarkOnCanvas]);

  // Persist reading progress
  useEffect(() => {
    if (!manifest || loading) return;
    const timer = setTimeout(() => {
      fetch("/api/reader/progress", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lastPage: currentPage }),
      }).catch(() => {});
    }, 450);
    return () => clearTimeout(timer);
  }, [currentPage, manifest, loading]);

  // Deterrents: keyboard shortcuts, tab blur, devtools resize heuristic
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        (e.ctrlKey || e.metaKey) &&
        ["s", "p", "u", "c"].includes(e.key.toLowerCase())
      ) {
        e.preventDefault();
      }
      if (e.key === "F12" || (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === "i")) {
        e.preventDefault();
        setObscured(true);
      }
      if (e.key === "ArrowRight") {
        setCurrentPage((p) => Math.min(numPages, p + 1));
      } else if (e.key === "ArrowLeft") {
        setCurrentPage((p) => Math.max(1, p - 1));
      }
    };

    const onVisibility = () => {
      setObscured(document.hidden);
    };
    const onBlur = () => setObscured(true);
    const onFocus = () => setObscured(false);
    const onResize = () => {
      const widthDiff = Math.abs(window.outerWidth - window.innerWidth);
      const heightDiff = Math.abs(window.outerHeight - window.innerHeight);
      if (widthDiff > 220 || heightDiff > 220) {
        setObscured(true);
      }
    };

    window.addEventListener("keydown", onKeyDown);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    window.addEventListener("resize", onResize);

    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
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

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 bg-obsidian text-ivory">
        <Loader2 className="w-8 h-8 text-gold animate-spin" />
        <p className="text-sm text-zinc-400">Loading Secure Reader...</p>
      </div>
    );
  }

  if (error || !manifest) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4 bg-obsidian text-ivory">
        <div className="max-w-md glass-card rounded-2xl p-8 border border-gold/30 text-center space-y-4">
          <h1 className="font-display text-2xl font-bold">Session Expired</h1>
          <p className="text-sm text-zinc-400">
            {error || "Please request a new magic reading link."}
          </p>
          <Link
            href="/access"
            className="inline-block px-6 py-3 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm"
          >
            Access My Book
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div
      onContextMenu={(e) => e.preventDefault()}
      className={`no-print-reader select-none min-h-screen flex flex-col transition-colors ${
        readerTheme === "dark"
          ? "bg-obsidian text-ivory"
          : "bg-ivory text-obsidian-900"
      }`}
    >
      {/* Top Reader Toolbar */}
      <header className="sticky top-0 z-30 border-b border-gold/20 backdrop-blur-md bg-obsidian-100/90 text-ivory px-4 py-3">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="text-xs font-bold tracking-widest uppercase text-gold hover:underline"
            >
              SOVEREIGN
            </Link>
            <span className="text-zinc-600">/</span>
            <div>
              <h1 className="text-sm font-bold leading-tight">
                {manifest.productTitle}
              </h1>
              <p className="text-[11px] text-zinc-400">
                Order #{manifest.orderNumber} • Watermarked Edition
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab("book")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                activeTab === "book"
                  ? "bg-gold text-obsidian-900"
                  : "border border-zinc-700 text-zinc-300"
              }`}
            >
              E-Book
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("videos")}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 ${
                activeTab === "videos"
                  ? "bg-gold text-obsidian-900"
                  : "border border-zinc-700 text-zinc-300"
              }`}
            >
              <PlayCircle className="w-3.5 h-3.5" />
              <span>Bonus Videos</span>
            </button>
            {manifest.enableStartWorkingModule && (
              <button
                type="button"
                onClick={() => setActiveTab("action")}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 ${
                  activeTab === "action"
                    ? "bg-gold text-obsidian-900"
                    : "border border-zinc-700 text-zinc-300"
                }`}
              >
                <Rocket className="w-3.5 h-3.5" />
                <span>Start Working</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="hidden sm:flex items-center gap-1.5 text-[11px] px-2.5 py-1 rounded-lg bg-obsidian-200 border border-zinc-800 text-zinc-300">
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

            {activeTab === "book" && (
              <>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(0.7, Number((z - 0.15).toFixed(2))))}
                  aria-label="Zoom out"
                  className="p-2 rounded-lg border border-zinc-700 hover:border-gold"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-xs font-mono w-11 text-center">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(1.9, Number((z + 0.15).toFixed(2))))}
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
      <main className="flex-1 flex flex-col items-center py-8 px-4 relative">
        {activeTab === "book" && (
          <>
            <div className="relative overflow-auto max-w-full rounded-xl shadow-2xl border border-gold/25 bg-white">
              <canvas
                ref={canvasRef}
                className={`block transition-all duration-200 ${
                  obscured ? "blur-xl opacity-15" : ""
                }`}
              />

              {renderingPage && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                  <Loader2 className="w-6 h-6 text-gold animate-spin" />
                </div>
              )}

              {obscured && (
                <div className="absolute inset-0 flex flex-col items-center justify-center p-6 text-center bg-obsidian/80 text-ivory">
                  <EyeOff className="w-8 h-8 text-gold mb-2" />
                  <p className="font-display text-xl font-bold">
                    Protected View Paused
                  </p>
                  <p className="text-xs text-zinc-400 mt-1 max-w-xs">
                    Content hides automatically when the window loses focus or
                    developer tools are detected. Click inside the page to
                    resume.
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

            {/* Pagination Footer */}
            <div className="mt-6 flex items-center gap-4 glass-card px-5 py-2.5 rounded-2xl border border-gold/25">
              <button
                type="button"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="p-2 rounded-lg hover:bg-gold/10 disabled:opacity-35"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <div className="text-xs sm:text-sm font-medium">
                Page{" "}
                <span className="font-mono font-bold text-gold">
                  {currentPage}
                </span>{" "}
                of {numPages}
              </div>
              <button
                type="button"
                disabled={currentPage >= numPages}
                onClick={() => setCurrentPage((p) => Math.min(numPages, p + 1))}
                className="p-2 rounded-lg hover:bg-gold/10 disabled:opacity-35"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
            </div>

            <p className="mt-4 text-[11px] text-zinc-500 flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-gold" />
              <span>
                Licensed exclusively to {manifest.watermarkText} • No downloads
              </span>
            </p>
          </>
        )}

        {activeTab === "videos" && (
          <div className="w-full max-w-4xl space-y-6">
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
                      Bonus Session #{vid.index} •{" "}
                      {vid.provider === "demo"
                        ? "Demo Video Briefing"
                        : vid.provider === "local"
                          ? "Uploaded Video Stream"
                          : vid.provider === "cloudinary"
                            ? vid.signed
                              ? "Signed Cloudinary Stream"
                              : "Cloudinary Stream"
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
                  Bonus Video Vault Ready for Bunny Stream IDs
                </p>
                <p className="text-xs text-zinc-400 max-w-md mx-auto">
                  Add Bunny Stream video IDs to this product in{" "}
                  <code>/admin</code> and configure{" "}
                  <code>BUNNY_STREAM_LIBRARY_ID</code> +{" "}
                  <code>BUNNY_STREAM_TOKEN_KEY</code> to stream protected bonus
                  videos here.
                </p>
              </div>
            )}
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
    </div>
  );
}
