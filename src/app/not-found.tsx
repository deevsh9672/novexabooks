import Link from "next/link";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { brandConfig } from "@/config/brand";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen flex flex-col">
      <Navbar brandName={brandConfig.name} />
      <main className="flex-1 flex items-center justify-center p-6 text-center bg-obsidian-radial">
        <div className="max-w-md space-y-5">
          <p className="font-mono text-sm text-gold tracking-widest">ERROR 404</p>
          <h1 className="font-display text-4xl sm:text-5xl font-bold">
            Page Not Found
          </h1>
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            The edition or page you are looking for has moved or does not exist.
          </p>
          <div className="flex justify-center gap-3">
            <Link
              href="/"
              className="px-6 py-3 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-sm"
            >
              Return Home
            </Link>
            <Link
              href="/access"
              className="px-6 py-3 rounded-xl border border-gold/30 text-sm font-semibold"
            >
              Access My Book
            </Link>
          </div>
        </div>
      </main>
      <Footer brandName={brandConfig.name} />
    </div>
  );
}
