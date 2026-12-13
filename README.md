# novexabooks — SOVEREIGN E-Book & Digital Vault Platform

A production-ready Next.js 15 (App Router) + TypeScript + Tailwind CSS + MongoDB/Mongoose platform built for selling high-leverage e-books and digital video vaults in India (INR), featuring a secure watermarked in-browser reader, server-verified Razorpay webhooks, Cloudflare R2 private storage, Bunny Stream signed videos, and Resend transactional emails.

---

## Quick Brand Customization

All brand defaults are centralized in [`src/config/brand.ts`](./src/config/brand.ts) and environment variables:
- `NEXT_PUBLIC_BRAND_NAME` (default: `SOVEREIGN`)
- `NEXT_PUBLIC_BRAND_DOMAIN` (default: `sovereignpress.in`)
- `NEXT_PUBLIC_PRIMARY_HEX` / `NEXT_PUBLIC_ACCENT_HEX`

---

## 1. Local Setup

```bash
# 1. Install dependencies
npm install

# 2. Configure environment
cp .env.example .env.local
# Edit .env.local with your MONGODB_URI and secrets

# 3. Seed sample e-book, sample private PDF, coupons, and reviews
npm run seed

# 4. Run development server
npm run dev
```

Open `http://localhost:3000` (landing), `http://localhost:3000/admin` (admin console), and `http://localhost:3000/access` (magic link portal).

---

## 2. Cashfree Payments + Webhook Setup

1. Create a Cashfree Payments account and enable **UPI, Cards, NetBanking, Wallets**.
2. Set `NEXT_PUBLIC_CASHFREE_ENV`, `CASHFREE_ENV` (`sandbox` or `production`), `CASHFREE_APP_ID`, and `CASHFREE_SECRET_KEY` in `.env`.
3. In **Cashfree Merchant Dashboard → Developers → Webhooks**, add:
   - **Webhook URL:** `https://yourdomain.com/api/webhooks/cashfree`
   - **Active Events:** `PAYMENT_SUCCESS_WEBHOOK`, `PAYMENT_FAILED_WEBHOOK`, `PAYMENT_USER_DROPPED_WEBHOOK`, `REFUND_STATUS_WEBHOOK`
   - **Secret:** Uses `CASHFREE_WEBHOOK_SECRET` (or `CASHFREE_SECRET_KEY`).
4. **Never trust client callbacks alone:** `/api/webhooks/cashfree` validates `x-webhook-signature` (`Base64(HMAC-SHA256(secret, timestamp + rawBody))`), transitions the order idempotently to `paid`, creates an `AccessGrant` with a SHA-256 hashed magic token, and sends the confirmation email via Brevo.
5. **Local testing without ngrok:**
   - When Cashfree keys are left as placeholder, the checkout modal provides a local sandbox trigger that calls `POST /api/dev/simulate-webhook` (which signs a genuine `PAYMENT_SUCCESS_WEBHOOK` payload with `x-webhook-signature` + `x-webhook-timestamp` and executes `processCashfreeWebhook`).
   - Or run: `npm run test:webhook <gatewayOrderId>`

---

## 3. Media Storage (Cloudinary) & Private PDFs (R2 / Local)

### Cloudinary (Images & Videos)
1. Create a **Cloudinary** account and copy your `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, and `CLOUDINARY_API_SECRET` into `.env`.
2. Set `MEDIA_STORAGE_DRIVER="cloudinary"`:
   - Cover images uploaded from `/admin` go straight to Cloudinary (`sovereign-ebook/covers`) with `quality: "auto"` & `fetch_format: "auto"`.
   - Teaser videos and bonus videos uploaded from `/admin` go to Cloudinary (`sovereign-ebook/videos`); bonus videos use `authenticated` delivery with HMAC-signed Cloudinary URLs (`cld-auth:<public_id>`).

### Private PDFs (Cloudflare R2 or Local Private Disk)
1. For production on Vercel or VPS, create a private bucket `sovereign-private-assets` in **Cloudflare R2** (no public domain) and set `STORAGE_DRIVER="r2"`, `R2_ENDPOINT`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, and `R2_PRIVATE_BUCKET`.
2. *(Optional)* Bunny Stream video IDs are also still supported if `BUNNY_STREAM_LIBRARY_ID` and `BUNNY_STREAM_TOKEN_KEY` are set.

---

## 4. Brevo Emails + Abandoned Checkout Cron

1. Create a **Brevo** account, verify your sender email (`EMAIL_FROM_ADDRESS`), and create a v3 API key (`BREVO_API_KEY`).
2. Set `EMAIL_PROVIDER="brevo"` (default) and `EMAIL_FROM_NAME` / `EMAIL_FROM_ADDRESS`. (Optional fallback: set `EMAIL_PROVIDER="resend"` and `RESEND_API_KEY`.)
3. Five React Email templates live in `src/server/emails/` and render cleanly to HTML via `@react-email/components` for Brevo's `/v3/smtp/email` API:
   - Order Confirmation + Magic Link
   - Access Resend
   - Refund Notice
   - Abandoned Checkout (1 hour after pending order)
   - Welcome Subscriber
3. **Cron:**
   - On **Vercel**, `vercel.json` triggers `/api/cron/abandoned-checkouts` every 20 minutes. Set `CRON_SECRET` in Vercel env vars.
   - On **VPS**, add to `crontab -e`:
     ```cron
     */20 * * * * curl -s -X POST https://yourdomain.com/api/cron/abandoned-checkouts -H "Authorization: Bearer YOUR_CRON_SECRET" > /dev/null
     ```

---

## 5. Deployment

### Option A: VPS (Ubuntu + Nginx + PM2 + Cloudflare)
```bash
git clone <repo> && cd sovereign-ebook
npm ci
cp .env.example .env   # fill production secrets
npm run build
npm run seed           # initial product + settings
pm2 start deploy/ecosystem.config.cjs
pm2 save
```
Copy `deploy/nginx.conf` to `/etc/nginx/sites-available/sovereign-ebook`, update `server_name`, enable it, and run Certbot or Cloudflare Full (Strict) SSL.

### Option B: Vercel
1. Push repository to GitHub and import into Vercel.
2. Add all environment variables from `.env.example` (`STORAGE_DRIVER="r2"` is required on serverless Vercel since local disk is ephemeral).
3. Deploy — `vercel.json` configures the abandoned-checkout cron automatically.

---

## 6. How to Add a New Book, Video, or Enable Catalog Mode

1. Sign in to `/admin` using `ADMIN_EMAIL` and `ADMIN_PASSCODE`.
2. Go to **Products**:
   - Choose type (`ebook`, `video`, or `course`), set price in INR, upload private PDF (stored in private R2), upload cover image, and paste Bunny Stream `previewVideoId` and comma-separated `bonusVideoIds`.
3. To switch from **Single-Book Mode** to **Multi-Product Shop**:
   - Go to **Site Settings**, check **Enable Multi-Product Shop Page (`/shop`)**, and click **Save & Revalidate**.
4. To enable the **"Start Working" 30-Day Action Plan** module in `/read` and landing preview:
   - Check **Enable "Start Working" Action Plan Flag** in **Site Settings**.
