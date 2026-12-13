import Link from "next/link";
import Image from "next/image";
import { redirect } from "next/navigation";
import { Navbar } from "@/components/Navbar";
import { Footer } from "@/components/Footer";
import { tryConnectDB } from "@/server/lib/db";
import { readDemoDb } from "@/server/lib/demo-store";
import { Product, SiteSetting } from "@/server/models";
import { brandConfig } from "@/config/brand";

export const dynamic = "force-dynamic";

export default async function ShopPage() {
  let showShop = false;
  let products: Array<{
    _id: string;
    type: string;
    title: string;
    slug: string;
    subtitle?: string;
    coverImage: string;
    price: number;
  }> = [];

  try {
    const conn = await tryConnectDB();
    if (!conn) {
      const db = readDemoDb();
      showShop = Boolean(db.settings.showShop);
      if (showShop) {
        products = db.products.filter((p) => p.published);
      }
    } else {
      const settings = await SiteSetting.findOne({ key: "default" }).lean();
      showShop = Boolean(settings?.showShop);
      if (showShop) {
        products = JSON.parse(
          JSON.stringify(
            await Product.find({ published: true }).sort({ featured: -1 }).lean()
          )
        );
      }
    }
  } catch {
    showShop = false;
  }

  if (!showShop) {
    redirect("/");
  }

  return (
    <div className="min-h-screen flex flex-col">
      <Navbar brandName={brandConfig.name} showShop />
      <main className="flex-1 py-16 bg-obsidian-radial">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="space-y-2">
            <p className="text-xs font-bold tracking-[0.2em] uppercase text-gold">
              DIGITAL CATALOG
            </p>
            <h1 className="font-display text-4xl font-bold">
              All Books, Videos &amp; Courses
            </h1>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {products.map((p) => (
              <div
                key={p._id}
                className="glass-card rounded-2xl p-5 flex flex-col justify-between gap-4 border border-gold/20"
              >
                <div className="space-y-4">
                  <div className="aspect-[3/4] relative rounded-xl overflow-hidden bg-obsidian-900">
                    <Image
                      src={p.coverImage || "/images/book-cover.svg"}
                      alt={p.title}
                      fill
                      className="object-cover"
                    />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-widest text-gold">
                      {p.type}
                    </span>
                    <h2 className="font-display text-2xl font-bold mt-1">
                      {p.title}
                    </h2>
                    {p.subtitle && (
                      <p className="text-xs text-zinc-400 mt-1 line-clamp-2">
                        {p.subtitle}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-zinc-800">
                  <span className="font-display text-2xl font-bold text-gold">
                    ₹{p.price.toLocaleString("en-IN")}
                  </span>
                  <Link
                    href={`/checkout?slug=${encodeURIComponent(p.slug)}`}
                    className="px-4 py-2 rounded-xl bg-gold-gradient text-obsidian-900 font-bold text-xs"
                  >
                    Buy Now
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </main>
      <Footer brandName={brandConfig.name} />
    </div>
  );
}
