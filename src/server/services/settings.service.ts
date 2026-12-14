import { tryConnectDB } from "../lib/db";
import { readDemoDb } from "../lib/demo-store";
import { Product, Review, SiteSetting } from "../models";

export async function getPublicSiteData() {
  const conn = await tryConnectDB();
  if (!conn) {
    const db = readDemoDb();
    const featuredProduct =
      db.products.find(
        (p) => p._id === db.settings.featuredProductId && p.published
      ) ||
      db.products.find((p) => p.published && p.featured) ||
      db.products.find((p) => p.published) ||
      null;

    const reviews = featuredProduct
      ? db.reviews.filter(
          (r) => r.productId === featuredProduct._id && r.approved
        )
      : [];

    return {
      settings: db.settings,
      featuredProduct,
      reviews,
    };
  }

  let settings = await SiteSetting.findOne({ key: "default" }).lean();
  if (!settings) {
    settings = (
      await SiteSetting.findOneAndUpdate(
        { key: "default" },
        { $setOnInsert: { key: "default" } },
        { upsert: true, new: true }
      ).lean()
    );
  }

  let featuredProduct = null;
  if (settings?.featuredProductId) {
    featuredProduct = await Product.findOne({
      _id: settings.featuredProductId,
      published: true,
    })
      .select("-__v")
      .lean();
  }

  if (!featuredProduct) {
    featuredProduct = await Product.findOne({ published: true })
      .sort({ featured: -1, createdAt: -1 })
      .select("-__v")
      .lean();
  }

  const reviews = featuredProduct
    ? await Review.find({
        productId: featuredProduct._id,
        approved: true,
      })
        .select("-__v")
        .sort({ createdAt: -1 })
        .limit(8)
        .lean()
    : [];

  return {
    settings: JSON.parse(JSON.stringify(settings)),
    featuredProduct: featuredProduct
      ? JSON.parse(JSON.stringify(featuredProduct))
      : null,
    reviews: JSON.parse(JSON.stringify(reviews)),
  };
}
