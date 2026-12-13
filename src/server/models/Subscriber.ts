import mongoose, { Schema, type Document, type Model } from "mongoose";

export interface ISubscriber extends Document {
  email: string;
  source: "exit-intent" | "footer" | "lead-magnet" | "checkout";
  createdAt: Date;
}

const SubscriberSchema = new Schema<ISubscriber>(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    source: {
      type: String,
      enum: ["exit-intent", "footer", "lead-magnet", "checkout"],
      default: "footer",
    },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

export const Subscriber: Model<ISubscriber> =
  mongoose.models.Subscriber ||
  mongoose.model<ISubscriber>("Subscriber", SubscriberSchema);
