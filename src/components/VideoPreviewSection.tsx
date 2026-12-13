"use client";

import React, { useState } from "react";
import { Play, ShieldCheck, Sparkles } from "lucide-react";
import { useThemeLang } from "./providers/ThemeLangProvider";
import { dictionary } from "@/lib/i18n";
import { DemoBriefingPlayer } from "./DemoBriefingPlayer";
import { AgentPartnerForm } from "./AgentPartnerForm";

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
              title={title}
            />
          )
        ) : (
          <div className="w-full h-full relative flex flex-col items-center justify-center p-6 text-center bg-[radial-gradient(circle_at_center,rgba(212,175,55,0.18)_0%,#050507_70%)]">
            <button
              type="button"
              onClick={() => setLoaded(true)}
              aria-label={`Play ${title}`}
              className="group w-16 h-16 sm:w-20 sm:h-20 rounded-full bg-gold-gradient text-obsidian-900 flex items-center justify-center shadow-2xl shadow-gold/30 hover:scale-105 transition-transform mb-4"
            >
              <Play className="w-7 h-7 sm:w-8 sm:h-8 ml-1 fill-obsidian-900" />
            </button>
            <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-gold mb-1">
              {badge}
            </span>
            <p className="font-display text-lg sm:text-2xl text-ivory font-semibold max-w-lg">
              {title}
            </p>
            <p className="text-xs text-zinc-400 mt-2 max-w-md flex items-center justify-center gap-1.5">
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
        )}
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
    <section id="preview-video" className="py-16 sm:py-24 relative">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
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

        {/* Video 1: Main E-Book Briefing */}
        <SingleVideoCard
          playback={playback}
          badge="VIDEO 01 • BOOK BRIEFING"
          title="Inside The 22-Page Novexabooks Wealth Blueprint"
        />

        {/* Video 2: Partner / Insurance Agent Opportunity Briefing */}
        <SingleVideoCard
          playback={secondaryPlayback}
          badge="VIDEO 02 • AGENT & PARTNER MODEL"
          title="How Certified Insurance & Partner Agents Earn Recurring Income"
        />

        {/* Contact Form Directly Below Videos */}
        <AgentPartnerForm />
      </div>
    </section>
  );
}
