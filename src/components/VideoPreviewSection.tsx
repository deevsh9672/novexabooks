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
  secondaryPlayback?: VideoPlaybackDescriptor | null;
}

function SingleVideoCard({
  playback,
  title,
  badge,
}: {
  playback?: VideoPlaybackDescriptor | null;
  title: string;
  badge: string;
}) {
  const [loaded, setLoaded] = useState(false);

  return (
    <div className="glass-card rounded-3xl p-5 sm:p-7 shadow-2xl shadow-black/40 border border-gold/25 flex flex-col items-center text-center space-y-5">
      {/* Animated Circular Video Container */}
      <div className="relative flex items-center justify-center">
        {/* Soft Pulsing Outer Gold Halo */}
        <div
          aria-hidden="true"
          className="video-pulse-halo absolute -inset-3 rounded-full bg-gold/25 blur-xl pointer-events-none"
        />

        {/* Rotating Gradient Orbit Ring */}
        <div className="relative w-64 h-64 sm:w-80 sm:h-80 rounded-full p-1.5 shadow-[0_0_45px_rgba(212,175,55,0.28)]">
          <div
            aria-hidden="true"
            className="video-orbit-ring absolute inset-0 rounded-full"
          />

          {/* Inner Circular Viewport */}
          <div className="relative z-10 w-full h-full rounded-full overflow-hidden bg-obsidian-900 border-2 border-obsidian-900 flex items-center justify-center">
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
                  className="w-full h-full object-cover bg-black rounded-full"
                />
              ) : (
                <iframe
                  src={playback.url}
                  loading="lazy"
                  className="w-full h-full border-0 rounded-full"
                  allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture;"
                  allowFullScreen
                  title={title}
                />
              )
            ) : (
              <div className="w-full h-full relative flex flex-col items-center justify-center p-6 text-center bg-[radial-gradient(circle_at_center,rgba(212,175,55,0.22)_0%,#050507_72%)]">
                {/* Animated Ping Ring Behind Play Button */}
                <div className="relative flex items-center justify-center">
                  <span
                    aria-hidden="true"
                    className="absolute w-20 h-20 rounded-full border border-gold/50 animate-ping"
                  />
                  <button
                    type="button"
                    onClick={() => setLoaded(true)}
                    disabled={!playback?.url}
                    aria-label={`Play ${title}`}
                    className="relative z-10 w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gold-gradient text-obsidian-900 flex items-center justify-center shadow-2xl shadow-gold/40 hover:scale-110 transition-transform disabled:opacity-60"
                  >
                    <Play className="w-7 h-7 sm:w-8 sm:h-8 fill-obsidian-900 ml-1" />
                  </button>
                </div>

                <span className="mt-4 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-gold/15 border border-gold/30 text-[10px] font-bold tracking-widest uppercase text-gold">
                  TAP TO WATCH
                </span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Labels Cleanly Below Circle */}
      <div className="space-y-2 max-w-sm">
        <span className="inline-block px-3 py-1 rounded-full bg-gold/15 border border-gold/30 text-[10px] font-bold tracking-widest uppercase text-gold">
          {badge}
        </span>
        <h3 className="font-display text-lg sm:text-xl font-bold text-zinc-900 dark:text-ivory leading-snug">
          {title}
        </h3>
        <p className="text-xs text-zinc-500 dark:text-zinc-400 flex items-center justify-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-gold shrink-0" />
          <span>
            {playback?.url
              ? playback.provider === "cloudinary"
                ? "Cloudinary Adaptive Stream • Protected Delivery"
                : playback.provider === "bunny"
                  ? "Tokenized Bunny Stream • Hotlink Protected"
                  : "Novexabooks Protected Video Stream"
              : "Upload video in /admin to stream live here."}
          </span>
        </p>
      </div>
    </div>
  );
}

export function VideoPreviewSection({
  playback,
  secondaryPlayback,
}: VideoPreviewSectionProps) {
  const { lang } = useThemeLang();
  const t = dictionary[lang].video;

  return (
    <section id="preview-video" className="py-14 sm:py-20 relative">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold tracking-[0.2em] uppercase text-gold">
            <Sparkles className="w-3.5 h-3.5" />
            {t.eyebrow}
          </span>
          <h2 className="font-display text-3xl sm:text-4xl font-bold leading-tight">
            {t.title}
          </h2>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            {t.subtitle}
          </p>
        </div>

        {/* 2 Animated Circular Videos Side-by-Side */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
          <SingleVideoCard
            playback={playback}
            badge="VIDEO 01 • BOOK PREVIEW"
            title="Inside The 16-Page Novexabooks Playbook"
          />

          <SingleVideoCard
            playback={secondaryPlayback}
            badge="VIDEO 02 • CREATOR & AGENT MODEL"
            title="Earn Recurring Income & 20% Commission"
          />
        </div>
      </div>
    </section>
  );
}
