# Aarambh Fashion — Full-Stack E-Commerce Platform

A production-ready Indian fashion & accessories e-commerce storefront and admin panel built with **React + Vite + TypeScript + Tailwind CSS** and **Supabase (Free Plan)**.

## Tech Stack
- **Frontend**: React 19, Vite, TypeScript, Tailwind CSS, React Router, TanStack React Query, React Hook Form + Zod, Zustand, Recharts, Lucide Icons, Sonner
- **Backend / Database / Auth / Storage**: Supabase Postgres, Row Level Security (RLS), Transactional PL/pgSQL RPCs, Supabase Auth, Supabase Storage, Supabase Realtime, Edge Functions

---

## Step-by-Step Setup Guide

### 1. Create a Supabase Project
1. Go to [supabase.com](https://supabase.com) and create a new **Free** project.
2. In **Project Settings → API**, copy your **Project URL** (`VITE_SUPABASE_URL`) and **anon public key** (`VITE_SUPABASE_ANON_KEY`).
   > **Security**: Never expose the `service_role` key in the frontend.

### 2. Run Database Migrations & Seed
Open **SQL Editor** in your Supabase Dashboard and run these files in exact order:
1. `supabase/migrations/001_schema.sql` — Tables, indexes, triggers, full-text search, `handle_new_user` trigger
2. `supabase/migrations/002_rls_policies.sql` — `is_admin()`, `is_email_verified()`, RLS policies on all 23 tables, and storage buckets (`product-images`, `banners`, `site-assets`)
3. `supabase/migrations/003_functions_rpc.sql` — Atomic `place_cod_order`, `cancel_order_customer`, `admin_update_order_status`, `validate_coupon`, `merge_guest_cart`
4. `supabase/seed.sql` — 7 categories + subcategories, 20 sample products with variants, 3 banners, default settings, static pages, serviceable PIN codes, and coupons (`AARAMBH10`, `WELCOME200`)

### 3. Configure Auth, Email Verification & Free Custom SMTP
1. In **Authentication → Providers → Email**, ensure **Confirm email** is **ENABLED**.
2. **Important Note on Free Plan Email Rate Limits**:
   Supabase's built-in email sender is heavily rate-limited (~2–4 emails/hour on the free tier). For production, configure a free custom SMTP provider in **Project Settings → Authentication → SMTP Settings**:
   - **Resend** (3,000 emails/month free): Host `smtp.resend.com`, Port `465`, User `resend`, Password `<RESEND_API_KEY>`
   - **Brevo** (300 emails/day free): Host `smtp-relay.brevo.com`, Port `587`
   - **Gmail SMTP** (up to 500/day with App Password): Host `smtp.gmail.com`, Port `465`
3. In **Authentication → Email Templates**, customize the **Confirm signup** and **Reset password** templates with **Aarambh Fashion** branding.

### 4. Make Yourself Admin
Sign up through `/signup` and verify your email. Then run this SQL in the Supabase SQL Editor:
```sql
UPDATE public.profiles
SET role = 'admin'
WHERE email = 'your-admin-email@example.com';
```
You can now sign in at `/admin/login` (or click **Admin Access** in the footer).

### 5. Optional: Order Confirmation Edge Function
Deploy the optional order email Edge Function:
```bash
supabase functions deploy send-order-email
supabase secrets set RESEND_API_KEY=re_xxx ADMIN_NOTIFICATION_EMAIL=orders@aarambhfashion.in
```
If not configured, the Admin Panel still receives instant **in-app Realtime notifications** for every new COD order.

### 6. Run Locally
```bash
cp .env.example .env
# Fill in VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env
npm install
npm run dev
```

### 7. Deploy to Vercel or Netlify
- Set build command: `npm run build`
- Set output directory: `dist`
- Add environment variables: `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
- Add a SPA rewrite rule (for Vercel, `vercel.json` or dashboard; for Netlify, `_redirects`: `/* /index.html 200`).

> **Keep Free Supabase Alive**: Free-tier Supabase projects pause after 7 days of inactivity. To prevent pausing, set up a free weekly ping (e.g. UptimeRobot or a GitHub Action cron calling `GET /rest/v1/site_settings?select=id` with your `apikey` header).

---

## Phase 2 Roadmap Ideas
1. **Online Payments (Razorpay / UPI)**: Add Razorpay Checkout using the existing `payment_method`, `payment_status`, and `payment_reference` columns on `orders`.
2. **Shipping Partner API (Shiprocket / Delhivery)**: Auto-generate AWB tracking numbers and pickup requests when an order moves to `Packed`.
3. **WhatsApp / SMS Order Notifications**: Automated order confirmation & out-for-delivery alerts via WhatsApp Business API or MSG91.
4. **Abandoned Cart Recovery**: Scheduled Edge Function emailing customers who leave items in `cart_items` for 24+ hours.
5. **Multi-Language Support (Hindi & Gujarati)**: Add `i18next` translations for regional shoppers.
