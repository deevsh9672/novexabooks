import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { CheckoutForm } from "@/components/CheckoutModal";
import { getPublicSiteData } from "@/server/services/settings.service";
import { brandConfig } from "@/config/brand";
import { Check, Lock, ShieldCheck } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CheckoutPage({
  searchParams,
}: {
  searchParams: Promise<{ slug?: string; coupon?: string }>;
}) {
  const sp = await searchParams;
  let data: Awaited<ReturnType<typeof getPublicSiteData>> | null = null;
  try {
    data = await getPublicSiteData();
  } catch {
    data = null;
  }

  const product = data?.featuredProduct || {
    _id: "000000000000000000000000",
    title: "The Novexabooks Playbook",
    titleHi: "द नोवेक्साबुक्स प्लेबुक",
    price: 159,
    compareAtPrice: 999,
  };

  const brandName = data?.settings?.brandName || brandConfig.name;

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar brandName={brandName} showShop={data?.settings?.showShop} />
      <main className="flex-1 py-12 sm:py-20 bg-obsidian-radial">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-5 space-y-6">
            <span className="text-xs font-bold tracking-[0.2em] uppercase text-gold-dark dark:text-gold">
              SECURE RAZORPAY CHECKOUT
            </span>
            <h1 className="font-display text-3xl sm:text-4xl font-bold">
              {product.title}
            </h1>
            <p className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
              Complete your order via UPI, Cards, or NetBanking. Your private
              reader link is generated and emailed immediately upon server
              payment verification.
            </p>
            <ul className="space-y-3 text-sm">
              {[
                "Full Digital Edition in Secure Browser Reader",
                "Bonus Video Vault Included",
                "Reads seamlessly on Mobile, Tablet & Desktop (up to 3 devices)",
                "Zero passwords — instant magic link access",
              ].map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <Check className="w-4 h-4 text-gold shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="glass-card rounded-xl p-4 flex items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
              <ShieldCheck className="w-5 h-5 text-gold shrink-0" />
              <span>
                Payments verified strictly via server-side signature &amp; webhook verification.
              </span>
            </div>
          </div>

          <div className="lg:col-span-7">
            <CheckoutForm product={product} initialCoupon={sp.coupon || ""} />
            <p className="mt-4 text-xs text-center text-zinc-500 flex items-center justify-center gap-1.5">
              <Lock className="w-3.5 h-3.5 text-gold" />
              <span>Need help? Write to {brandConfig.supportEmail}</span>
            </p>
          </div>
        </div>
      </main>
      <Footer brandName={brandName} socialLinks={data?.settings?.socialLinks} />
    </div>
  );
}
