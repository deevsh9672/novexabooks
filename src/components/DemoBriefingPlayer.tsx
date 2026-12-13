"use client";

import React, { useEffect, useRef, useState } from "react";
import { Pause, Play, RotateCcw, ShieldCheck } from "lucide-react";

interface SlideFrame {
  tag: string;
  headline: string;
  body: string;
}

const BRIEFINGS: Record<string, { title: string; durationSec: number; slides: SlideFrame[] }> = {
  "demo:teaser": {
    title: "The 3-Lever Indian Wealth Blueprint (90s Briefing)",
    durationSec: 45,
    slides: [
      {
        tag: "01 / THE LINEAR TRAP",
        headline: "Why Salary Increments Never Compound",
        body: "Selling 10 hours a day caps your upside. Ownership of repeatable digital assets removes the ceiling.",
      },
      {
        tag: "02 / HIGH-TICKET STACKS",
        headline: "Pair Two Skills Into a ₹50k–₹2.5L Offer",
        body: "Clients pay to eliminate revenue bottlenecks—not for raw hours. Package outcomes in 14-day sprints.",
      },
      {
        tag: "03 / CAPITAL SWEEP",
        headline: "Sweep 50% Surplus Into Sovereign Assets",
        body: "Run your personal brand like a holding company and unlock asymmetric compounding across INR cycles.",
      },
    ],
  },
  "demo:bonus-1": {
    title: "Bonus Session #1: Packaging a ₹25,000 Fixed-Scope Pilot",
    durationSec: 60,
    slides: [
      {
        tag: "BONUS 01 • OFFER ARCHITECTURE",
        headline: "Never Pitch Retainers on Call #1",
        body: "Lead with a fast, low-friction 14-day diagnostic sprint so founders experience ROI immediately.",
      },
      {
        tag: "BONUS 01 • PRICING ANCHOR",
        headline: "3-Tier Proposal Structure in INR",
        body: "Anchor ₹25k / ₹60k / ₹1.25L side by side so the middle tier becomes the default decision.",
      },
    ],
  },
  "demo:bonus-2": {
    title: "Bonus Session #2: Distribution Flywheel & UPI Conversion",
    durationSec: 60,
    slides: [
      {
        tag: "BONUS 02 • OWNED AUDIENCE",
        headline: "Turn Proof-of-Work Into Email Subscribers",
        body: "Every case teardown feeds your newsletter and instant Razorpay UPI checkout without ad burn.",
      },
      {
        tag: "BONUS 02 • TREASURY",
        headline: "3-Account Cash-Flow Allocation Rule",
        body: "Split incoming revenue automatically into Operating, GST/Tax Reserve, and Sovereign Treasury.",
      },
    ],
  },
  "demo:bonus-3": {
    title: "Bonus Session #3: High-Ticket Closing Script Walkthrough",
    durationSec: 60,
    slides: [
      {
        tag: "BONUS 03 • DISCOVERY CALL",
        headline: "Quantify Cost of Inaction First",
        body: "Ask 4 diagnostic questions before mentioning price so your fee feels like a bargain.",
      },
    ],
  },
};

export function DemoBriefingPlayer({
  videoRefKey,
  autoStart = false,
}: {
  videoRefKey: string;
  autoStart?: boolean;
}) {
  const briefing = BRIEFINGS[videoRefKey] || BRIEFINGS["demo:teaser"];
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [playing, setPlaying] = useState(autoStart);
  const [elapsed, setElapsed] = useState(0);

  useEffect(() => {
    if (!playing) return;
    const interval = setInterval(() => {
      setElapsed((prev) => {
        if (prev + 0.1 >= briefing.durationSec) {
          setPlaying(false);
          return briefing.durationSec;
        }
        return Number((prev + 0.1).toFixed(1));
      });
    }, 100);
    return () => clearInterval(interval);
  }, [playing, briefing.durationSec]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = 960;
    const h = 540;
    canvas.width = w;
    canvas.height = h;

    // Background luxury gradient
    const grad = ctx.createRadialGradient(w * 0.5, h * 0.35, 30, w * 0.5, h * 0.5, w * 0.75);
    grad.addColorStop(0, "#1D1910");
    grad.addColorStop(0.55, "#0B0B10");
    grad.addColorStop(1, "#050507");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle animated gold geometric ring
    const angle = elapsed * 0.45;
    ctx.save();
    ctx.translate(w * 0.82, h * 0.28);
    ctx.rotate(angle);
    ctx.strokeStyle = "rgba(212, 175, 55, 0.22)";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 120, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeRect(-72, -72, 144, 144);
    ctx.restore();

    // Active slide
    const slideIdx = Math.min(
      briefing.slides.length - 1,
      Math.floor((elapsed / briefing.durationSec) * briefing.slides.length)
    );
    const slide = briefing.slides[slideIdx];

    // Tag
    ctx.fillStyle = "#D4AF37";
    ctx.font = "bold 16px sans-serif";
    ctx.fillText(slide.tag, 64, 130);

    // Gold divider
    ctx.fillStyle = "rgba(212, 175, 55, 0.45)";
    ctx.fillRect(64, 150, 88, 3);

    // Headline
    ctx.fillStyle = "#FAF8F2";
    ctx.font = "bold 40px Georgia, serif";
    ctx.fillText(slide.headline, 64, 225, w - 128);

    // Body wrap
    ctx.fillStyle = "#D4D4D8";
    ctx.font = "22px sans-serif";
    const words = slide.body.split(" ");
    let line = "";
    let y = 290;
    for (const word of words) {
      const test = (line + " " + word).trim();
      if (ctx.measureText(test).width > w - 160) {
        ctx.fillText(line, 64, y);
        line = word;
        y += 34;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, 64, y);

    // Watermark corner
    ctx.fillStyle = "rgba(212, 175, 55, 0.55)";
    ctx.font = "bold 13px sans-serif";
    ctx.fillText("SOVEREIGN PRESS • DEMO BRIEFING STREAM", 64, h - 42);
  }, [elapsed, briefing]);

  const pct = Math.min(100, (elapsed / briefing.durationSec) * 100);
  const fmt = (sec: number) =>
    `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(
      Math.floor(sec % 60)
    ).padStart(2, "0")}`;

  return (
    <div className="relative w-full h-full bg-black flex flex-col justify-between select-none">
      <canvas
        ref={canvasRef}
        onClick={() => setPlaying((p) => !p)}
        className="w-full h-full object-contain cursor-pointer"
      />

      {/* Video Controls Bar */}
      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/95 via-black/70 to-transparent p-3 sm:p-4 space-y-2">
        <input
          type="range"
          min={0}
          max={briefing.durationSec}
          step={0.5}
          value={elapsed}
          onChange={(e) => setElapsed(Number(e.target.value))}
          aria-label="Seek video"
          className="w-full accent-[#D4AF37] cursor-pointer h-1.5"
        />
        <div className="flex items-center justify-between text-xs text-zinc-200">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => {
                if (elapsed >= briefing.durationSec) setElapsed(0);
                setPlaying((p) => !p);
              }}
              className="p-1.5 rounded-lg bg-gold text-obsidian-900 font-bold"
              aria-label={playing ? "Pause" : "Play"}
            >
              {playing ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4 fill-obsidian-900" />
              )}
            </button>
            <button
              type="button"
              onClick={() => {
                setElapsed(0);
                setPlaying(true);
              }}
              className="p-1.5 rounded-lg border border-zinc-700 hover:border-gold"
              aria-label="Restart"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono text-[11px]">
              {fmt(elapsed)} / {fmt(briefing.durationSec)}
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 text-[11px] text-gold">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>{briefing.title}</span>
          </div>
        </div>
        <div
          className="hidden"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
