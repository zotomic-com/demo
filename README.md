# Material Flask — Zotomic Demo Store

Interactive 3D product landing page and storefront (Vite + React + TypeScript) with Supabase auth, catalog, checkout, order tracking and an admin dashboard.

## Features

- WebGL hero canvas, pinned product showcase, thermal comparison slider and finish configurator
- Storefront: shop, product pages, bag drawer, checkout and public order tracking
- Accounts: email/password auth via Supabase (falls back to a local demo store when Supabase is not configured)
- Admin dashboard: products, orders, payment gateways, delivery partners, CMS and tracking logs
- Hardened database: Row Level Security on every table, server-side pricing/stock RPCs and DB rate limiting

## Stack

- Vite 8, React 19, TypeScript
- Supabase (Postgres + Auth + RLS)
- GSAP, Lenis, lucide-react

## Run locally

```bash
npm install
cp .env.example .env.local   # then fill in the VITE_ values
npm run dev                  # http://localhost:3000
```

Required frontend variables (`.env.local`, browser-safe public values only):

```env
VITE_SUPABASE_URL=https://<project-ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=<publishable key>
```

If these are omitted the app runs in a localStorage-backed demo mode.

## Database setup

Apply `supabase/schema.sql` first, then `supabase/seed.sql`, in the Supabase SQL Editor (or via the Supabase Management API). The schema creates:

- Tables: `profiles`, `rate_limits`, `products`, `wishlists`, `reviews`, `product_comments`, `payment_gateways`, `delivery_partners`, `orders`, `order_items`, `order_timeline`, `site_settings`, `tracking_logs`
- RPCs: `create_order_atomic`, `track_order_public`, `vote_review_helpful`, `enforce_rate_limit`
- Public view: `catalog_public` (hides internal `cost`)

## Create the admin account

Run once locally; never expose the secret key or password to the frontend:

```bash
SUPABASE_URL=https://<project-ref>.supabase.co \
SUPABASE_SECRET_KEY=<secret key> \
ADMIN_EMAIL=admin@example.com \
ADMIN_PASSWORD=<strong password> \
node scripts/setup-admin.mjs
```

## Build & deploy

```bash
npm run build     # outputs to dist/
npm run lint      # tsc --noEmit
```

`vercel.json` configures Vite, `dist` output and SPA rewrites. On Vercel, set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` for the Production, Preview and Development environments.

## Project layout

```
src/pages/        Landing, Shop, Product, Checkout, Auth, UserDashboard, AdminDashboard
src/context/      StoreContext (state, Supabase sync, checkout, auth)
src/components/   Header, Footer, BagDrawer, ProductCard, admin tabs
src/webgl/        Hero and specs WebGL canvases
src/lib/          Supabase client, crypto, rate limiting, error helpers
supabase/         schema.sql, seed.sql
scripts/          setup-admin.mjs
```
