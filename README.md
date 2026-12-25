# DHAN KUBER RUMMY (धन कुबेर रम्मी)

> **शाही अंदाज़, शानदार खेल** — *Royal Style, Magnificent Play*

A mobile-first, responsive, free-to-play **13-card Indian Rummy** entertainment web application built with **React + Vite + Tailwind CSS + Lucide React + React Router + Supabase (PostgreSQL, Auth, Realtime, Edge Functions)**, ready for **GitHub + Vercel + PWA** deployment.

> **Free-to-Play Compliance Pledge:** This application uses strictly non-purchasable, non-transferable, and non-redeemable virtual entertainment points. There are zero real-money deposits, betting, wagering, cash prizes, or withdrawals.

---

## Key Features Implemented

### 1. Brand Identity & Bilingual UI (EN / हिं)
- Royal black (`#070709`), antique gold (`#D4AF37`), emerald green (`#0A4D38`), and deep purple (`#2D1640`) design system.
- Bespoke **Kuber-inspired SVG Emblem** (`src/components/KuberEmblem.jsx` & `public/emblem.svg`).
- Premium English + Devanagari typography (`Cinzel`, `Noto Serif Devanagari`, `Plus Jakarta Sans`).
- Instant **English & Hindi** switcher (`src/context/LanguageContext.jsx`).

### 2. Full 13-Card Indian Rummy Engine (`src/lib/rummyEngine.js`)
- Double deck (2 × 52 + 2 Printed Jokers = **106 cards**) with CSPRNG Fisher-Yates shuffle (`crypto.getRandomValues`).
- Wild Joker cut indicator (if Printed Joker is cut, Aces become Wild Jokers).
- Automatic card sorting & intelligent meld grouping (`autoArrangeHand`).
- Live validation pills for **Pure Sequence**, **Impure Sequence**, **Set** (strictly distinct suits!), and **Invalid**.
- Full **13-card Declaration validation** (min 2 sequences, min 1 pure, zero deadwood).
- Invalid declaration handling (80-point max penalty), **First Drop (20 pts)**, **Middle Drop (40 pts)**.
- Smart **Royal AI opponents** (*Maharaja Vikram*, *Rani Padmavati*, *Pandit Aryaman*) with 3 skill tiers.
- Mid-game **Reconnection support** persisted across refreshes.
- Synthesized **Web Audio SFX** with mute toggle.

### 3. Dual-Mode Architecture (Instant Play + Supabase Production)
- **Out-of-the-Box Local Play Mode:** When `.env.local` is not yet configured, the app runs seamlessly using local persistence + `BroadcastChannel` cross-tab room synchronization so you can play, test wallet rewards, unlock/equip cosmetics, and inspect the admin dashboard right away!
  - Demo Player: `player@dhankuberrummy.in` / `Player@1234`
  - Demo Admin: `admin@dhankuberrummy.in` / `Admin@1234`
  - Free Promo Codes: `KUBER2026`, `SHAHI500`, `NAMASTE`
- **Live Supabase Cloud Mode:** Drop your credentials into `.env.local` and deploy the included SQL & Edge Functions for full server-authoritative gameplay, Auth, Realtime, and RLS.

### 4. Security & Governance
- `supabase/schema.sql`: Complete PostgreSQL schema with immutable wallet ledger, audit logs, error monitoring, rate-limit buckets, and public leaderboard view.
- `supabase/rls_policies.sql`: Strict Row Level Security policies — clients cannot modify `virtual_chips`, `role`, `is_suspended`, `deck_server_only`, or opponent hands (`hand_server_only`).
- `supabase/rpc_functions.sql`: Atomic `SECURITY DEFINER` RPCs using `FOR UPDATE` row locking and idempotency keys.
- `supabase/functions/`: Server-authoritative Edge Functions (`rummy-engine`, `wallet-claim`, `admin-actions`).
- `vercel.json`: SPA fallback routing + security headers (`CSP`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Permissions-Policy`).

---

## Project Structure

```text
dhan-kuber-rummy/
├── public/                 # manifest.json, sw.js (PWA), emblem.svg
├── supabase/
│   ├── schema.sql          # Tables, enums, triggers, views
│   ├── rls_policies.sql    # Strict Row Level Security & column revokes
│   ├── rpc_functions.sql   # Atomic wallet, promo, cosmetic & admin RPCs
│   └── functions/          # Deno Edge Functions (server-authoritative engine)
├── src/
│   ├── components/         # Emblem, PlayingCard, Navbar, Footer, Modals, Guards
│   ├── context/            # Language, Auth, Store (Wallet/Shop/Rooms/Admin)
│   ├── i18n/               # English & Hindi translations
│   ├── lib/                # rummyEngine, supabaseClient, security, sounds, mockData
│   └── pages/              # Landing, Auth, Dashboard, Lobby, Play, Wallet, Shop,
│                           # Profile, Leaderboard, Achievements, Admin, Legal
├── tests/                  # Node assert unit tests for 13-card Rummy engine
├── vercel.json             # Production headers & SPA rewrite
└── vite.config.js
```

---

## Setup & Local Development

### Prerequisites
- **Node.js 18+** (LTS recommended: https://nodejs.org or `winget install OpenJS.NodeJS.LTS`)
- **npm 9+**

### Run Locally
```bash
cd dhan-kuber-rummy
npm install
npm run test:engine   # Verify 13-card Indian Rummy engine rules
npm run dev           # Start Vite dev server at http://localhost:5173
```

### Build for Production
```bash
npm run build
npm run preview
```

---

## Supabase Backend Setup (Free Tier)

1. Create a free project at [supabase.com](https://supabase.com).
2. Open the **SQL Editor** and run in order:
   1. `supabase/schema.sql`
   2. `supabase/rls_policies.sql`
   3. `supabase/rpc_functions.sql`
3. Deploy Edge Functions via Supabase CLI:
   ```bash
   supabase functions deploy rummy-engine
   supabase functions deploy wallet-claim
   supabase functions deploy admin-actions
   ```
4. Copy `.env.example` to `.env.local` and set:
   ```env
   VITE_SUPABASE_URL=https://YOUR_PROJECT_REF.supabase.co
   VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
   ```
5. Promote your administrator account in SQL Editor:
   ```sql
   update public.profiles set role = 'admin' where username = 'your_username';
   ```

---

## Deploy to Vercel (Free Tier)

1. Push `dhan-kuber-rummy/` to a GitHub repository.
2. Import the repository into [vercel.com](https://vercel.com).
3. Framework Preset: **Vite** | Build Command: `npm run build` | Output Directory: `dist`.
4. Add environment variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`).
5. Deploy! PWA installation works automatically over HTTPS in Android Chrome and desktop browsers.

---

## License & Compliance
Intended strictly as a **free-to-play entertainment application** with virtual points having zero monetary value. Review local regional laws before making any commercial modifications.

---

## Compliant Monetization Setup (Free-to-Play + Ads)

DHAN KUBER RUMMY includes a built-in, non-intrusive **Google AdSense-ready monetization layer** plus a **Hosted Creator Support page** (`/support-creator`) so you can monetize safely without violating gaming laws or exposing personal bank/UPI QR codes publicly:

1. **Google AdSense Display Ads** (`src/components/AdBanner.jsx`, `public/ads.txt`)
   - Placed strictly outside active gameplay: Landing Page, Lobby, Dashboard, Shop, and Post-Match Summary.
   - Replace `pub-0000000000000000` in `public/ads.txt` with your approved AdSense Publisher ID.
   - Add `VITE_ADSENSE_CLIENT_ID` and slot IDs in `.env.local` (or Vercel Environment Variables).
   - Toggle ads anytime from **Admin Dashboard → Monetization**.
2. **Optional Rewarded Sponsor Bonus** (`WalletPage.jsx`)
   - Free-point preview flow (+250 virtual entertainment points, max 5/day) ready to wire to AdSense H5 Games Ads or AdMob Rewarded SDK.
3. **Voluntary Creator Support Link** (`/support-creator`)
   - Set `VITE_SUPPORT_LINK_URL` to a hosted link (e.g., Buy Me a Coffee, Ko-fi, or Razorpay Merchant Payment Page). Zero chips, rewards, or gameplay advantages are tied to tips.
4. **Dual-Model Option (Ads + Cosmetic-Only Store)**
   - Paid currencies/packs (if added later via Razorpay/Cashfree) must **only** unlock visual cosmetics or Ad-Free passes—**never** convert into Rummy chips, entry fees, or cash value.
