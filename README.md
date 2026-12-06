# MONSTER ARTIST 444 — E-Commerce Platform

**NOT JUST A CAN. IT'S ART.**

Production-ready full-stack e-commerce platform for **MONSTER ARTIST 444**, an independent handmade decorative art brand transforming ordinary beverage cans into illuminated artwork.

---

## Tech Stack

- **Frontend / Full-Stack**: Next.js 15 (App Router), TypeScript, Tailwind CSS v4, Framer Motion, Lucide Icons
- **Database & Auth & Storage**: Supabase (PostgreSQL with RLS & atomic RPC transactions, Supabase Auth, Supabase Storage)
- **Payments**: Razorpay (Official server-side order creation, HMAC-SHA256 signature verification, webhook handler, configurable COD)
- **Email**: Resend (Transactional order confirmation & custom quote notifications)
- **Shipping**: Indian PIN code validation + optional Shiprocket API integration
- **Deployment**: Vercel

---

## Required External Credentials Before Accepting Real Orders

Before going live with real customer orders, you must configure the following external accounts and credentials in `.env.local` (and Vercel Project Environment Variables):

1. **Supabase Project** (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`)
2. **Razorpay Merchant Account** (`NEXT_PUBLIC_RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`) — *Use Test Mode keys (`rzp_test_...`) until merchant KYC and live mode are approved.*
3. **Resend Account** (`RESEND_API_KEY`, `RESEND_FROM_EMAIL`) — For automated order confirmation & custom quote emails.
4. **Shiprocket Account** *(Optional)* (`SHIPROCKET_EMAIL`, `SHIPROCKET_PASSWORD`) — For live courier serviceability & ETD checks.
5. **GA4 / Meta Pixel** *(Optional)* (`NEXT_PUBLIC_GA4_MEASUREMENT_ID`, `NEXT_PUBLIC_META_PIXEL_ID`) — Respects cookie consent.

---

## Setup Instructions

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
```bash
cp .env.example .env.local
```
Fill in your Supabase, Razorpay (Test Mode), and Resend credentials.

### 3. Run Supabase Migrations & Seed Data
In your Supabase SQL Editor, run the files in order:
1. `supabase/migrations/001_initial_schema.sql`
2. `supabase/migrations/002_rls_policies.sql`
3. `supabase/migrations/003_functions.sql`
4. `supabase/seed.sql`

> **Note on Starter Products**: The 6 starter products in `seed.sql` are created as unpublished drafts with `0` price and `0` stock so you can enter your verified selling prices, stock quantities, dimensions, and electrical specifications in `/admin` before publishing.

### 4. Create Your First Admin User
1. Sign up normally via `/account/login` (or create a user in Supabase Auth).
2. Copy that user's UUID from Supabase Auth -> Users.
3. Run in Supabase SQL Editor:
```sql
INSERT INTO public.admin_roles (user_id, role)
VALUES ('YOUR-USER-UUID-HERE', 'super_admin');
```
4. Sign in at `/admin/login`.

### 5. Run Locally
```bash
npm run dev
```

---

## Testing & Verification

Run unit tests:
```bash
npx vitest run
```

Run TypeScript & production build check:
```bash
npx tsc --noEmit
npm run build
```

---

## Vercel Deployment

1. Push this repository to GitHub.
2. Import the project in Vercel.
3. Add all environment variables from `.env.example` in Vercel Project Settings.
4. Configure your Razorpay Webhook URL to `https://your-domain.com/api/webhooks/razorpay` for events `payment.captured`, `payment.failed`, and `refund.processed`.
5. Deploy.
