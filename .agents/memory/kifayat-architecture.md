---
name: Kifayat app architecture
description: Full-stack architecture decisions for the Kifayat e-commerce app — router choice, auth pattern, API proxy, MongoDB, and known stubs.
---

## Stack
- **Frontend**: `artifacts/kifayat` — React + Vite + Wouter + TanStack Query + Framer Motion + Tailwind v4
- **Backend**: `artifacts/api-server` — Express + Mongoose + JWT cookies

## Key decisions

**Router**: Wouter (not TanStack Router). All routes are `<Route>` / `<Switch>` in `src/App.tsx`. Params passed as props to page components (e.g. `<Route path="/products/:slug">{(params) => <ProductDetailPage slug={params.slug} />}</Route>`).

**Auth**: JWT HttpOnly cookie (`kifayat_token`), 30-day session stored in MongoDB `UserSessions`. `protect` middleware in `artifacts/api-server/src/middleware/auth.ts`. `useAuth()` in `src/lib/auth-store.ts` bootstraps from `GET /api/auth/me` on mount.

**API proxy**: Vite dev server proxies `/api/*` → `http://localhost:8080`. This is configured in `artifacts/kifayat/vite.config.ts` under `server.proxy`.

**Cart**: localStorage-only (`src/lib/cart-store.ts`). No backend cart sync.

**Static seed data**: `src/lib/shop-data.ts` exports 8 products and 6 categories. These are used as fallback when the API returns no products (e.g. empty DB).

**Image resolution**: `src/lib/product-image-map.ts` maps slug/url strings to bundled asset imports.

**Known stubs**:
- Wishlist: no backend model. `WishlistButton.tsx` shows "coming soon" toast.
- Q&A section: `QASection` in `ReviewsAndQA.tsx` returns null.
- Admin dashboard: route `/admin` not yet built.
- Blog: static placeholder pages.

## Secrets / env vars (all set in shared env)
- `MONGODB_URI` — MongoDB Atlas connection string
- `JWT_SECRET` — 64-char hex string
- `EMAIL_USER` / `EMAIL_PASS` — Gmail + app password for OTP sending

**Why:** Without MONGODB_URI the api-server exits at boot. Without JWT_SECRET tokens cannot be signed/verified. Email is optional — OTPs fall back to `console.log`.
