# SyloTea Architecture

Parallel rebuild of the live [`../sylotea`](../sylotea) app with the same design and COD behaviour, organised as a **domain modular monolith**.

## Layout

```
src/
  app/                         # Thin Next.js routes (pages + API adapters)
  components/                  # Cross-route presentation (home, layout, seo)
  modules/
    catalog/                   # Categories, products, variants, shop UI
    cart/                      # Zustand cart + cart UI
    orders/                    # Place order use case, order repo, checkout UI
    customers/                 # Guest phone identity, register/login, account session
    returns/                   # Return requests, refund reversals, disputes
    analytics/                 # Completed-shipment metrics, unsettled debt
    stock/                     # Availability / qty helpers + stock repo
    admin/                     # Auth, stores, managers/staff, audit, change requests
    communications/            # Resend order emails
    media/                     # img.sylotea.com + invoice PDF pipeline
  shared/
    db/                        # Drizzle client, schema, migrations, seed
    config/                    # env, site, delivery, BD locations
    lib/                       # money, totals, seo, rate-limit
    ui/                        # Shared primitives (ContactForm, PageHeader)
```

## Rules

1. **Repositories** (`modules/*/repository.ts`) are the only places that query tables for their domain.
2. **Use cases** (e.g. `modules/orders/place-order.ts`, `modules/admin/create-manager.ts`) own business flow; route handlers only adapt HTTP.
3. **Shared kernel** has no domain rules — only config, DB connection, and pure helpers.
4. **Schema stays unified** in `shared/db/schema.ts` (Drizzle MySQL constraint).
5. Prefer `@/modules/<domain>/…` imports over the compatibility barrel `@/shared/db/queries`.
6. **Roles** are `admin` | `manager` | `staff` (plus bootstrap). Managers and staff always have a `store_id`.
7. **Product ownership** is `products.owner_store_id`. Storefront queries must omit it (`PUBLIC_PRODUCT_COLUMNS`).
8. **Audit** writes go through `modules/admin/audit.ts`. The MySQL table is append-only (UPDATE/DELETE triggers).
9. **Run 2:** `commission_rate_versions` (per-store channel agreements) and `products.publish_state` (draft → pending_publish → live ↔ edit_pending → suspended). Only `live` is sellable on shop/cart/counter.
10. **Run 3:** Mixed carts split into `order_shipments` (one per `owner_store_id`) under one customer `order_ref`. Delivery comes from `store_delivery_rates` (per-zone charge + free threshold on that store’s merchandise only); parent delivery is the sum. Each shipment snapshots commission bps/base/share/net at place/record time. Offline sales set `attempted_by`. Managers see/update only their shipments; staff need `can_manage_online_orders` for online. Customer surfaces never show store id/name — only “Shipment N of M”.
11. **Run 4:** `customers` keyed on normalised BD phone (guest auto-created at checkout; register sets password). HMAC `customer_session` (prefer `CUSTOMER_SESSION_SECRET`). Signed-in checkout locks name/phone/email. `return_requests` per delivered shipment → manager decide → refund records `platform_share_reversed` / `manager_net_reversed` (shipment snapshot stays immutable) → dispute → admin `admin_resolved`. No payment gateway; customer payloads never include store id/name.
12. **Run 5:** `modules/analytics` aggregates **delivered** shipments only (snapshots − refund reversals) for admin (all stores) and manager (own store). Review-queue indicator (pending publish/edit, oldest wait, hidden-by-edit). Admin audit viewer (`audit.read`). Commission settlement flag on `order_shipments` (`commission_settled_at`) records debt cleared — no money movement. Staff never get analytics.

## Compatibility

- Live reference app: `../sylotea` (do not break production from here).
- Fresh MySQL install: `shared/db/migrations/001_schema.sql` → `002_catalog_seed.sql` → optional `003_demo_orders.sql` (no incremental ALTERs)
- Same env vars as v1 (see `.env.local.example`).
- Marketplace roadmap and Run boundaries: [`update-plan.md`](update-plan.md).
