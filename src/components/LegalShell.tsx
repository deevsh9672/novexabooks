import React from "react";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { brandConfig } from "@/config/brand";

export function LegalShell({
  title,
  eyebrow,
  children,
}: {
  title: string;
  eyebrow: string;
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar brandName={brandConfig.name} />
      <main className="flex-1 py-14 sm:py-20 bg-obsidian-radial">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
          <div className="space-y-2 border-b border-gold/20 pb-6">
            <p className="text-xs font-bold tracking-[0.2em] uppercase text-gold">
              {eyebrow}
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-bold">
              {title}
            </h1>
          </div>
          <div className="prose prose-zinc dark:prose-invert max-w-none space-y-4 text-sm sm:text-base text-zinc-600 dark:text-zinc-300 leading-relaxed">
            {children}
          </div>
        </div>
      </main>
      <Footer brandName={brandConfig.name} />
    </div>
  );
}
