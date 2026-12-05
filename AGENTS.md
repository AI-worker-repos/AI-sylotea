<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory) before writing any code. Heed deprecation notices.

<!-- END:nextjs-agent-rules -->

---

## SyloTea — Agent Context

**Parallel rebuild** of the live SyloTea COD store. Reference implementation (do not break): `../sylotea`. Architecture notes: [`ARCHITECTURE.md`](ARCHITECTURE.md).

### Stack (do not change without discussion)

Next.js 16 App Router · Tailwind 4 · Drizzle + MySQL · Zustand · Zod · Resend (orders) · EmailJS (contact) · HMAC admin sessions · cPanel standalone. **No payment gateway. No Prisma/Redux/React Query.**

### Domain layout

| Domain | Path | Owns |
|---|---|---|
| Catalog | `src/modules/catalog` | products, categories, pricing lookups, shop UI |
| Cart | `src/modules/cart` | Zustand cart + cart UI |
| Orders | `src/modules/orders` | `placeOrder` use case, order repo, checkout UI |
| Stock | `src/modules/stock` | availability helpers + stock repo |
| Admin | `src/modules/admin` | auth, stores, managers/staff, audit, change requests |
| Communications | `src/modules/communications` | Resend order emails |
| Media | `src/modules/media` | img host + invoice PDF |
| Shared | `src/shared` | db client/schema, env, site, money, totals |

### Hard rules

- Catalog and prices come from **MySQL** at runtime. Seed TS under `modules/catalog/seed` is fallback/seed only.
- Storefront layout is `force-dynamic` so empty DB at build does not bake empty nav into deploy ZIPs.
- `/api/orders` must stay thin; business logic lives in `modules/orders/place-order.ts`. Always **reprice server-side**.
- Env secrets only via `shared/config/env.server.ts` (computed `process.env[key]`).
- Delivery via `computeDeliveryCharge` / `computeOrderTotals` — never hardcode charges.
- Brand: green primary, Merienda + Open Sans, mobile-first BD COD UX.
- Prefer `@/modules/<domain>/repository` over `@/shared/db/queries` barrel.
- Fresh DB SQL lives only in `src/shared/db/migrations/` (`001_schema` → `002_catalog_seed` → optional `003_demo_orders`). Never reintroduce incremental ALTER migration files.

### What never to do

- Do not add a payment gateway.
- Do not commit `.env.local`.
- Do not put Drizzle queries in route handlers or React components.
- Do not expand the old flat `src/lib/` — put new code in the matching domain module.
