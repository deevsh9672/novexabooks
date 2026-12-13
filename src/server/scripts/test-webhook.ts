import crypto from "crypto";
import { loadLocalEnv } from "../lib/load-env";
loadLocalEnv();

/**
 * Signs and dispatches a genuine Cashfree `PAYMENT_SUCCESS_WEBHOOK` locally
 * to test signature verification, idempotency, AccessGrant creation, and Brevo email dispatch.
 *
 * Usage:
 *   npx tsx src/server/scripts/test-webhook.ts <gatewayOrderId> [url]
 */
async function main() {
  const gatewayOrderId = process.argv[2];
  const endpoint =
    process.argv[3] || "http://localhost:3000/api/webhooks/cashfree";
  const secret =
    process.env.CASHFREE_WEBHOOK_SECRET ||
    process.env.CASHFREE_SECRET_KEY ||
    "dev_local_cashfree_webhook_secret";

  if (!gatewayOrderId) {
    console.error(
      "Usage: npx tsx src/server/scripts/test-webhook.ts <gatewayOrderId> [endpoint]"
    );
    process.exit(1);
  }

  const timestamp = String(Date.now());
  const payload = JSON.stringify({
    type: "PAYMENT_SUCCESS_WEBHOOK",
    event_time: new Date().toISOString(),
    data: {
      order: {
        order_id: gatewayOrderId,
        order_currency: "INR",
      },
      payment: {
        cf_payment_id: `cf_test_${Date.now()}`,
        payment_status: "SUCCESS",
        payment_group: "upi",
      },
    },
  });

  const signature = crypto
    .createHmac("sha256", secret)
    .update(`${timestamp}${payload}`, "utf8")
    .digest("base64");

  const res = await fetch(endpoint, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-webhook-timestamp": timestamp,
      "x-webhook-signature": signature,
    },
    body: payload,
  });

  const json = await res.json();
  console.log("Cashfree Webhook Response:", res.status, json);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
