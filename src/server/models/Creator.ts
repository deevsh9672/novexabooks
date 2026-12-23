import mongoose, { Schema, type Document, type Model } from "mongoose";

export type CreatorStatus = "active" | "blocked";
export type CreatorEligibilityStatus = "pending" | "eligible" | "not_eligible";
export type SocialVerificationMethod =
  | "none"
  | "oauth"
  | "admin"
  | "pending_admin";
export type SocialPlatform = "instagram" | "facebook" | "youtube";
export type PayoutMethod = "upi" | "bank";

export interface ISocialPlatformAccount {
  connected: boolean;
  handle?: string;
  profileUrl?: string;
  accountId?: string;
  followersCount: number;
  verifiedBy: SocialVerificationMethod;
  eligible: boolean;
  encryptedAccessToken?: string;
  encryptedRefreshToken?: string;
  connectedAt?: Date;
}

export interface ICreator extends Document {
  name: string;
  phone: string;
  email: string;
  passwordHash: string;
  creatorSlug: string;
  status: CreatorStatus;
  eligibilityStatus: CreatorEligibilityStatus;
  adminNote?: string;
  socialAccounts: {
    instagram: ISocialPlatformAccount;
    facebook: ISocialPlatformAccount;
    youtube: ISocialPlatformAccount;
  };
  commentSettings: {
    keywords: string[];
    dmMessageTemplate: string;
    youtubeReplyTemplate: string;
    defaultCommentReply?: string;
    selectedReelId?: string;
    selectedReelUrl?: string;
    selectedProductId?: string;
    instagramEnabled: boolean;
    facebookEnabled: boolean;
    youtubeEnabled: boolean;
  };
  payoutDetails: {
    method: PayoutMethod;
    upiId?: string;
    accountHolderName?: string;
    bankName?: string;
    accountNumber?: string;
    ifscCode?: string;
  };
  stats: {
    totalClicks: number;
    totalSalesCount: number;
    instagramSales: number;
    facebookSales: number;
    youtubeSales: number;
    directSales: number;
    totalEarningsInr: number;
    pendingCommissionInr: number;
    availableBalanceInr: number;
    pendingWithdrawalInr: number;
    completedPayoutInr: number;
  };
  createdAt: Date;
  updatedAt: Date;
}

const SocialAccountSubSchema = new Schema<ISocialPlatformAccount>(
  {
    connected: { type: Boolean, default: false },
    handle: { type: String, trim: true },
    profileUrl: { type: String, trim: true },
    accountId: { type: String, trim: true },
    followersCount: { type: Number, default: 0, min: 0 },
    verifiedBy: {
      type: String,
      enum: ["none", "oauth", "admin", "pending_admin"],
      default: "none",
    },
    eligible: { type: Boolean, default: false },
    encryptedAccessToken: { type: String },
    encryptedRefreshToken: { type: String },
    connectedAt: { type: Date },
  },
  { _id: false }
);

const CreatorSchema = new Schema<ICreator>(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    passwordHash: { type: String, required: true },
    creatorSlug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    status: {
      type: String,
      enum: ["active", "blocked"],
      default: "active",
      index: true,
    },
    eligibilityStatus: {
      type: String,
      enum: ["pending", "eligible", "not_eligible"],
      default: "pending",
      index: true,
    },
    adminNote: { type: String, trim: true },
    socialAccounts: {
      instagram: { type: SocialAccountSubSchema, default: () => ({}) },
      facebook: { type: SocialAccountSubSchema, default: () => ({}) },
      youtube: { type: SocialAccountSubSchema, default: () => ({}) },
    },
    commentSettings: {
      keywords: {
        type: [String],
        default: ["LINK", "BUY", "BOOK"],
      },
      dmMessageTemplate: {
        type: String,
        default:
          "Namaste! Here is your exclusive link to read & unlock the digital book (₹159): {{link}}",
      },
      youtubeReplyTemplate: {
        type: String,
        default:
          "Namaste! Read the free 3-page preview & unlock the full digital book here: {{link}}",
      },
      defaultCommentReply: {
        type: String,
        default: "Link sent to your DM! Check your inbox 📩",
      },
      selectedReelId: { type: String, trim: true },
      selectedReelUrl: { type: String, trim: true },
      selectedProductId: { type: String, trim: true },
      instagramEnabled: { type: Boolean, default: true },
      facebookEnabled: { type: Boolean, default: true },
      youtubeEnabled: { type: Boolean, default: true },
    },
    payoutDetails: {
      method: { type: String, enum: ["upi", "bank"], default: "upi" },
      upiId: { type: String, trim: true },
      accountHolderName: { type: String, trim: true },
      bankName: { type: String, trim: true },
      accountNumber: { type: String, trim: true },
      ifscCode: { type: String, trim: true, uppercase: true },
    },
    stats: {
      totalClicks: { type: Number, default: 0 },
      totalSalesCount: { type: Number, default: 0 },
      instagramSales: { type: Number, default: 0 },
      facebookSales: { type: Number, default: 0 },
      youtubeSales: { type: Number, default: 0 },
      directSales: { type: Number, default: 0 },
      totalEarningsInr: { type: Number, default: 0 },
      pendingCommissionInr: { type: Number, default: 0 },
      availableBalanceInr: { type: Number, default: 0 },
      pendingWithdrawalInr: { type: Number, default: 0 },
      completedPayoutInr: { type: Number, default: 0 },
    },
  },
  { timestamps: true }
);

export const Creator: Model<ICreator> =
  mongoose.models.Creator || mongoose.model<ICreator>("Creator", CreatorSchema);
