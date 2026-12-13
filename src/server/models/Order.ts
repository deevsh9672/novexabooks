import mongoose, { Schema, type Document, type Model, type Types } from "mongoose";

export type OrderStatus = "pending" | "paid" | "failed" | "refunded";
export type PaymentGateway = "cashfree" | "razorpay";

export interface IOrder extends Document {
  orderNumber: string;
  user: Types.ObjectId;
  productId: Types.ObjectId;
  couponCode?: string;
  discountAmount: number;
  amount: number;
  currency: string;
  paymentGateway: PaymentGateway;
  gatewayOrderId: string;
  paymentSessionId?: string;
  razorpayOrderId?: string;
  paymentId?: string;
  status: OrderStatus;
  abandonedEmailSentAt?: Date;
  paidAt?: Date;
  refundedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const OrderSchema = new Schema<IOrder>(
  {
    orderNumber: { type: String, required: true, unique: true, index: true },
    user: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    productId: {
      type: Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true,
    },
    couponCode: { type: String, uppercase: true, trim: true },
    discountAmount: { type: Number, default: 0 },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, default: "INR" },
    paymentGateway: {
      type: String,
      enum: ["cashfree", "razorpay"],
      default: "cashfree",
    },
    gatewayOrderId: { type: String, required: true, unique: true, index: true },
    paymentSessionId: { type: String },
    razorpayOrderId: { type: String, sparse: true, index: true },
    paymentId: { type: String, index: true },
    status: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending",
      index: true,
    },
    abandonedEmailSentAt: { type: Date },
    paidAt: { type: Date },
    refundedAt: { type: Date },
  },
  { timestamps: true }
);

OrderSchema.index({ status: 1, createdAt: 1 });

export const Order: Model<IOrder> =
  mongoose.models.Order || mongoose.model<IOrder>("Order", OrderSchema);
