import Razorpay from "razorpay";
import { serverEnv } from "../lib/env";

let client: Razorpay | null = null;

export function isRazorpayConfigured(): boolean {
  const id = serverEnv.razorpayKeyId;
  const secret = serverEnv.razorpayKeySecret;
  return Boolean(
    id &&
      secret &&
      !id.includes("xxxxxx") &&
      !secret.includes("xxxxxx")
  );
}

export function getRazorpayClient(): Razorpay {
  if (!isRazorpayConfigured()) {
    throw new Error("RAZORPAY_NOT_CONFIGURED");
  }
  if (!client) {
    client = new Razorpay({
      key_id: serverEnv.razorpayKeyId,
      key_secret: serverEnv.razorpayKeySecret,
    });
  }
  return client;
}

export async function createRazorpayOrder(params: {
  amountInr: number;
  receipt: string;
  notes?: Record<string, string>;
}): Promise<{ id: string; amountPaise: number; currency: string; isMock: boolean }> {
  const amountPaise = Math.round(params.amountInr * 100);

  if (!isRazorpayConfigured()) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("Razorpay keys must be configured in production");
    }
    return {
      id: `order_dev_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      amountPaise,
      currency: "INR",
      isMock: true,
    };
  }

  const rp = getRazorpayClient();
  const created = await rp.orders.create({
    amount: amountPaise,
    currency: "INR",
    receipt: params.receipt,
    notes: params.notes,
  });

  return {
    id: created.id,
    amountPaise: Number(created.amount),
    currency: created.currency,
    isMock: false,
  };
}
