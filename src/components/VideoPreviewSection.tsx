"use client";

import React, { useState } from "react";
import { Play, ShieldCheck, Sparkles } from "lucide-react";
import { useThemeLang } from "./providers/ThemeLangProvider";
import { dictionary } from "@/lib/i18n";
import { DemoBriefingPlayer } from "./DemoBriefingPlayer";

export interface VideoPlaybackDescriptor {
  kind: "video" | "iframe" | "demo";
  url: string;
  signed: boolean;
  provider: "cloudinary" | "bunny" | "local" | "demo";
}

interface VideoPreviewSectionProps {
  playback?: VideoPlaybackDescriptor | null;
}

export function VideoPreviewSection({ playback }: VideoPreviewSectionProps) {
  const { lang } = useThemeLang();
  const t = dictionary[lang].video;
  const [loaded, setLoaded] = useState(false);

  return (
    <section id="preview-video" className="py-16 sm:py-24 relative">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center max-w-2xl mx-auto mb-10 space-y-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.2em] uppercase text-gold">
            <Sparkles className="w-3.5 h-3.5" />
            {t.eyebrow}
          </span>
          <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-bold leading-tight">
            {t.title}
          </h2>
          <p className="text-sm sm:text-base text-zinc-600 dark:text-zinc-400">
            {t.subtitle}
          </p>
        </div>

        <div className="glass-card rounded-2xl p-2 sm:p-3 shadow-2xl shadow-black/40 border border-gold/25">
          <div className="relative aspect-video rounded-xl overflow-hidden bg-obsidian-900 flex items-center justify-center">
            {playback?.url && loaded ? (
              playback.kind === "demo" ? (
                <DemoBriefingPlayer videoRefKey={playback.url} autoStart />
              ) : playback.kind === "video" ? (
                <video
                  src={playback.url}
                  controls
                  autoPlay
                  playsInline
                  controlsList="nodownload"
                  disablePictureInPicture
                  className="w-full h-full object-contain bg-black"
                />
              ) : (
                <iframe
                  src={playback.url}
                  loading="lazy"
                  className="w-full h-full border-0"
                  allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
                  allowFullScreen
                  title="Sovereign Playbook Preview"
                />
              )
            ) : (
              <div className="w-full h-full relative flex flex-col items-center justify-center p-6 text-center bg-[radial-gradient(circle_at_center,rgba(212,175,55,0.18)_0%,#050507_70%)]">
                <button
                  type="button"
                  onClick={() => setLoaded(true)}
                  aria-label="Play Preview Briefing"
                  className="group w-20 h-20 rounded-full bg-gold-gradient text-obsidian-900 flex items-center justify-center shadow-2xl shadow-gold/30 hover:scale-105 transition-transform mb-5"
                >
                  <Play className="w-8 h-8 ml-1 fill-obsidian-900" />
                </button>
                <p className="font-display text-xl sm:text-2xl text-ivory font-semibold max-w-lg">
                  {playback?.url
                    ? "Click to Stream 90-Second Founder Briefing"
                    : "The 3-Lever Indian Wealth Blueprint (Briefing)"}
                </p>
                <p className="text-xs text-zinc-400 mt-2 max-w-md flex items-center justify-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-gold shrink-0" />
                  <span>
                    {playback?.url
                      ? playback.provider === "cloudinary"
                        ? "Cloudinary Adaptive Stream • Protected Delivery"
                        : "Tokenized Bunny Stream • Hotlink Protected"
                      : "Upload teaser video via Cloudinary in /admin or set BUNNY_STREAM_LIBRARY_ID."}
                  </span>
                </p>
                {loaded && !playback?.url && (
                  <div className="mt-4 px-4 py-2 rounded-lg bg-obsidian-100/90 border border-gold/30 text-xs text-gold-light">
                    Demo Preview Mode: Upload a video to Cloudinary in{" "}
                    <code>/admin</code> → Products to stream your live teaser here.
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
