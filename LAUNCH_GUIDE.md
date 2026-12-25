# DHAN KUBER RUMMY — Online Publishing, AdSense & BGMI-Style Earning Guide

This checklist takes your finished website from local build to a live public HTTPS website earning through **Google AdSense** + **BGMI-style Cosmetic-Only Shahi Diamonds & Royal Pass**.

---

## Step 1: Verify Locally

Inside `dhan-kuber-rummy/`:
```powershell
npm install
npm run test:engine   # Confirms all 13-card Indian Rummy rules pass
npm run build         # Produces optimized production dist/ bundle
npm run preview       # Preview exact production site at http://localhost:4173
```

---

## Step 2: Upload to GitHub (Free)

1. Create a free account at [github.com](https://github.com) and create a new repository named `dhan-kuber-rummy`.
2. In PowerShell inside `dhan-kuber-rummy/`:
   ```powershell
   git init
   git add .
   git commit -m "Launch Dhan Kuber Rummy v1.0"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/dhan-kuber-rummy.git
   git push -u origin main
   ```

---

## Step 3: Publish Online via Vercel (Free HTTPS)

1. Go to [vercel.com](https://vercel.com) → **Sign in with GitHub** → **Add New Project**.
2. Select `dhan-kuber-rummy`.
3. Verify build settings:
   - **Framework Preset:** Vite
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
4. Click **Deploy** — Vercel gives you a live public HTTPS URL (e.g. `https://dhan-kuber-rummy.vercel.app`) plus automatic Android PWA install support!
5. *(Recommended for AdSense approval)* Connect a custom domain (`.in` or `.com`) in Vercel → **Settings → Domains**.

---

## Step 4: Connect Supabase Live Backend (Free Tier)

1. Create a free project at [supabase.com](https://supabase.com).
2. In **SQL Editor**, run in order:
   1. `supabase/schema.sql`
   2. `supabase/rls_policies.sql`
   3. `supabase/rpc_functions.sql`
3. In Vercel → **Settings → Environment Variables**, add:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Redeploy on Vercel.
5. Make yourself Admin in Supabase SQL Editor:
   ```sql
   update public.profiles set role = 'admin' where username = 'YOUR_USERNAME';
   ```

---

## Step 5: Activate Google AdSense Revenue

1. Sign up at [google.com/adsense](https://www.google.com/adsense) using your live HTTPS domain.
2. Once given your Publisher ID (`ca-pub-XXXXXXXXXXXX`):
   - Edit `public/ads.txt` and replace `pub-0000000000000000` with your real `pub-XXXXXXXXXXXX`.
   - In Vercel **Environment Variables**, add:
     - `VITE_ADSENSE_CLIENT_ID=ca-pub-XXXXXXXXXXXX`
     - `VITE_ADSENSE_SLOT_LANDING=...`
     - `VITE_ADSENSE_SLOT_LOBBY=...`
     - `VITE_ADSENSE_SLOT_DASHBOARD=...`
     - `VITE_ADSENSE_SLOT_POSTMATCH=...`
     - `VITE_ADSENSE_SLOT_SHOP=...`
3. Redeploy on Vercel. All preview placeholders automatically switch to live Google AdSense ads!

**AdSense Approval Tips:**
- Keep Privacy Policy, Terms & Conditions, Free-to-Play Notice, and Contact pages live (already built in `/legal/*`!).
- Never place ads over active gameplay cards (already compliant — ads only appear on Landing, Lobby, Dashboard, Shop, and Post-Match Summary).

---

## Step 6: Activate BGMI-Style Shahi Diamonds & Royal Pass (Razorpay)

1. Register a merchant account at [razorpay.com](https://razorpay.com) (using a business/current account, KYC, and proper GST/tax setup — **never** a personal P2P UPI QR screenshot).
2. Add Razorpay secrets in Supabase Edge Functions:
   ```bash
   supabase secrets set RAZORPAY_KEY_ID=rzp_live_...
   supabase secrets set RAZORPAY_KEY_SECRET=...
   supabase secrets set RAZORPAY_WEBHOOK_SECRET=...
   supabase functions deploy diamond-checkout
   ```
3. Add `VITE_RAZORPAY_KEY_ID=rzp_live_...` to Vercel Environment Variables.
4. Keep **strict separation** intact:
   - **Shahi Diamonds** → cosmetic card backs, table felt, avatars, badges, and **Ad-Free Royal Pass** ONLY.
   - **Virtual Points (Rummy Chips)** → 100% free only, never purchasable or redeemable.

---

## Optional: Creator Tip Link (Zero In-Game Rewards)

Set `VITE_SUPPORT_LINK_URL` in Vercel (e.g. Buy Me a Coffee, Ko-fi, or a Razorpay Payment Page) to activate the button on `/support-creator`.
