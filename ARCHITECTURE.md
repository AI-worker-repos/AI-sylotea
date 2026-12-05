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
9. **Run 2:** `commission_rate_versions` (per-store channel agreements) and `products.publish_state` (draft → pending_publish → live ↔ edit_pending → suspended). Only `live` is sellable on shop/cart/counter. Commission snapshots on orders are Run 3.

## Compatibility

- Live reference app: `../sylotea` (do not break production from here).
- Fresh MySQL install: `shared/db/migrations/001_schema.sql` → `002_catalog_seed.sql` → optional `003_demo_orders.sql` (no incremental ALTERs)
- Same env vars as v1 (see `.env.local.example`).
- Marketplace roadmap and Run boundaries: [`update-plan.md`](update-plan.md).
