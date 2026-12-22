import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export type WithdrawalStatus = "pending" | "approved" | "paid" | "rejected";

export interface ICreatorWithdrawal extends Document {
  creatorId: Types.ObjectId;
  amountInr: number;
  method: "upi" | "bank";
  payoutSnapshot: {
    upiId?: string;
    accountHolderName?: string;
    bankName?: string;
    accountNumber?: string;
    ifscCode?: string;
  };
  status: WithdrawalStatus;
  utrReference?: string;
  adminNote?: string;
  processedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const CreatorWithdrawalSchema = new Schema<ICreatorWithdrawal>(
  {
    creatorId: {
      type: Schema.Types.ObjectId,
      ref: "Creator",
      required: true,
      index: true,
    },
    amountInr: { type: Number, required: true, min: 1 },
    method: { type: String, enum: ["upi", "bank"], required: true },
    payoutSnapshot: {
      upiId: { type: String },
      accountHolderName: { type: String },
      bankName: { type: String },
      accountNumber: { type: String },
      ifscCode: { type: String },
    },
    status: {
      type: String,
      enum: ["pending", "approved", "paid", "rejected"],
      default: "pending",
      index: true,
    },
    utrReference: { type: String, trim: true },
    adminNote: { type: String, trim: true },
    processedAt: { type: Date },
  },
  { timestamps: true }
);

export const CreatorWithdrawal: Model<ICreatorWithdrawal> =
  mongoose.models.CreatorWithdrawal ||
  mongoose.model<ICreatorWithdrawal>(
    "CreatorWithdrawal",
    CreatorWithdrawalSchema
  );
