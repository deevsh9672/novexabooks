import mongoose, { Schema, type Document, type Model } from "mongoose";

export type ProductType = "ebook" | "video" | "course";

export interface IProduct extends Document {
  type: ProductType;
  title: string;
  titleHi?: string;
  slug: string;
  subtitle?: string;
  subtitleHi?: string;
  description: string;
  descriptionHi?: string;
  coverImage: string;
  price: number;
  compareAtPrice?: number;
  fileKey: string;
  pagesPrefix?: string;
  totalPages: number;
  freePreviewPages: number;
  previewVideoId?: string;
  secondaryVideoId?: string;
  bonusVideoIds: string[];
  language: "en" | "hi" | "bilingual";
  published: boolean;
  featured: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ProductSchema = new Schema<IProduct>(
  {
    type: {
      type: String,
      enum: ["ebook", "video", "course"],
      default: "ebook",
      required: true,
    },
    title: { type: String, required: true, trim: true },
    titleHi: { type: String, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, index: true },
    subtitle: { type: String, trim: true },
    subtitleHi: { type: String, trim: true },
    description: { type: String, required: true },
    descriptionHi: { type: String },
    coverImage: { type: String, required: true },
    price: { type: Number, required: true, min: 1 },
    compareAtPrice: { type: Number, min: 0 },
    fileKey: { type: String, default: "" },
    pagesPrefix: { type: String },
    totalPages: { type: Number, default: 22, min: 1 },
    freePreviewPages: { type: Number, default: 3, min: 1 },
    previewVideoId: { type: String, trim: true },
    secondaryVideoId: { type: String, trim: true },
    bonusVideoIds: { type: [String], default: [] },
    language: {
      type: String,
      enum: ["en", "hi", "bilingual"],
      default: "bilingual",
    },
    published: { type: Boolean, default: true, index: true },
    featured: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

export const Product: Model<IProduct> =
  mongoose.models.Product || mongoose.model<IProduct>("Product", ProductSchema);
