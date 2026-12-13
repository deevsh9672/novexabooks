import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export interface IActiveSession {
  sessionId: string;
  userAgent: string;
  ipHash: string;
  lastSeenAt: Date;
  createdAt: Date;
}

export interface IAccessGrant extends Document {
  userId: Types.ObjectId;
  productId: Types.ObjectId;
  orderId: Types.ObjectId;
  tokenHash: string;
  activeSessions: IActiveSession[];
  maxDevices: number;
  lastPage: number;
  revoked: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const ActiveSessionSchema = new Schema<IActiveSession>(
  {
    sessionId: { type: String, required: true },
    userAgent: { type: String, default: "Unknown Device" },
    ipHash: { type: String, default: "" },
    lastSeenAt: { type: Date, default: Date.now },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const AccessGrantSchema = new Schema<IAccessGrant>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true,
    },
    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      required: true,
      unique: true,
      index: true,
    },
    tokenHash: { type: String, required: true, unique: true, index: true },
    activeSessions: { type: [ActiveSessionSchema], default: [] },
    maxDevices: { type: Number, default: 3, min: 1 },
    lastPage: { type: Number, default: 1, min: 1 },
    revoked: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);

export const AccessGrant: Model<IAccessGrant> =
  mongoose.models.AccessGrant ||
  mongoose.model<IAccessGrant>("AccessGrant", AccessGrantSchema);
