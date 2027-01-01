# Material Flask — Zotomic Demo Store

Interactive 3D product landing page and storefront (Vite + React + TypeScript) with Supabase auth, catalog, checkout, order tracking and an admin dashboard.

## Features

- WebGL hero canvas, pinned product showcase, thermal comparison slider and finish configurator
- Storefront: shop, product pages, bag drawer, checkout and public order tracking
- Accounts: email/password auth via Supabase (falls back to a local demo store when Supabase is not configured)
- Admin dashboard: products (with multi-image gallery editor — add, remove, reorder/cover), orders, payment gateways, delivery partners, CMS and tracking logs
- Checkout: adjust product quantities with + / − steppers directly in the order summary
- Fully database-driven: products, orders, CMS (hero/logo/gallery images), gateways, delivery partners, reviews, comments, tracking logs and uploaded media are stored in Supabase
- Hardened database: Row Level Security on every table, server-side pricing/stock RPCs and DB rate limiting

## Stack

- Vite 8, React 19, TypeScript
- Supabase (Postgres + Auth + Storage + RLS)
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

Apply in order in the Supabase SQL Editor (or via the Supabase Management API):

1. `supabase/schema.sql` — tables, RLS policies, triggers, RPCs and storage bucket
2. `supabase/migrations/20270101_db_driven_site.sql` — Storage bucket policies, tracking-log inserts and editorial content support (for projects created from an earlier schema)
3. `supabase/migrations/20270102_product_gallery_and_checkout.sql` — normalizes product galleries (cover image first, deduplicated, no empty entries) and enforces that `products.gallery` is a JSON array of strings
4. `supabase/seed.sql` — full catalog (5 products), reviews, comments, demo orders, payment gateways, delivery partners and complete CMS/tracking settings pointing at Supabase Storage media URLs

The schema creates:

- Tables: `profiles`, `rate_limits`, `products`, `wishlists`, `reviews`, `product_comments`, `payment_gateways`, `delivery_partners`, `orders`, `order_items`, `order_timeline`, `site_settings`, `tracking_logs`
- Storage bucket `site-media` (public read, admin-only upload/update/delete via `public.is_admin()`) for hero, logo, product and showcase images
- RPCs: `create_order_atomic`, `track_order_public`, `vote_review_helpful`, `enforce_rate_limit`
- Public view: `catalog_public` (hides internal `cost`)

When `VITE_SUPABASE_*` are configured, Supabase is the single source of truth and the app clears legacy localStorage store keys; localStorage is only used in the offline demo fallback mode.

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
src/lib/          Supabase client, DB mappers/loaders (db.ts), crypto, rate limiting, error helpers
supabase/         schema.sql, seed.sql, migrations/
scripts/          setup-admin.mjs
```
