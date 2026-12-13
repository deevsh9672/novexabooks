import crypto from "crypto";
import { loadLocalEnv } from "../lib/load-env";
loadLocalEnv();

/**
 * Signs and dispatches a genuine Razorpay `payment.captured` webhook locally
 * to test signature verification, idempotency, AccessGrant creation, and email dispatch.
 *
 * Usage:
 *   npx tsx src/server/scripts/test-webhook.ts <razorpayOrderId> [url]
 */
async function main() {
  const razorpayOrderId = process.argv[2];
  const endpoint =
    process.argv[3] || "http://localhost:3000/api/webhooks/razorpay";
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET || "dev-webhook-secret";

  if (!razorpayOrderId) {
    console.error(
      "Usage: npx tsx src/server/scripts/test-webhook.ts <razorpayOrderId> [endpoint]"
    );
    process.exit(1);
  }

  const payload = JSON.stringify({
    entity: "event",
    account_id: "acc_test",
    event: "payment.captured",
    contains: ["payment"],
    payload: {
      payment: {
        entity: {
          id: `pay_test_${Date.now()}`,
          order_id: razorpayOrderId,
          status: "captured",
          method: "upi",
        },
      },
    },
    created_at: Math.floor(Date.now() / 1000),
  });

  const signature = crypto
    .createHmac("sha256", secret)
    .update(payload, "utf8")
    .digest("hex");

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-razorpay-signature": signature,
    },
    body: payload,
  });

  const json = await res.json();
  console.log("Webhook Response:", res.status, json);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
