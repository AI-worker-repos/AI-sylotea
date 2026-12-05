# Database — fresh phpMyAdmin install

Canonical SQL lives **here** (`src/shared/db/migrations`). Do not use the old incremental ALTER files from v1.

## Host notes (cPanel / MariaDB)

MariaDB rejects `CHECK` constraints that reference a column also used in a
`FOREIGN KEY` (error `#1901`). `001_schema.sql` therefore does **not** declare
`chk_admin_store` on `admin_users.store_id`; the role↔store invariant lives in
app code. Other CHECKs (commission bps, delivery charges) are fine — those
columns are not FK targets.

## Order (empty database)

| # | File | Required | Purpose |
|---|---|---|---|
| 1 | [`001_schema.sql`](001_schema.sql) | Yes | Full final schema (stores, products+publish_state, commission_rate_versions, store_delivery_rates, order_shipments+settlement, customers, return_requests, change requests, orders, audit) |
| 2 | [`002_catalog_seed.sql`](002_catalog_seed.sql) | Yes | Live catalog from v1 dump (12 categories, 44 products + variants with stock flags), house store, role_permissions, house delivery rates |
| 3 | [`003_demo_orders.sql`](003_demo_orders.sql) | No | Optional demo from v1 dump: guests, 26 orders (online+offline), house shipments, lines — **skip on production** |

**Run 2–5 notes:** rebuild scratch DB after pulling schema changes. House store (id 1) is treated as commission-accepted in app code and is seeded with all five zone delivery rates (legacy global charges + ৳3000 free threshold). Non-house managers need offered+accepted rates per channel **and** complete delivery rates before online sell. Global `FREE_DELIVERY_THRESHOLD` / `deliveryZones[*].charge` in `shared/config/delivery.ts` remain seed/estimate defaults only. Set `CUSTOMER_SESSION_SECRET` (falls back to `ADMIN_SESSION_SECRET` if unset). Delivered shipments start unsettled (`commission_settled_at` NULL) until an admin marks them settled.

```text
001_schema.sql  →  002_catalog_seed.sql  →  (optional) 003_demo_orders.sql
```

1. Create an empty MySQL database in cPanel/phpMyAdmin.
2. Select it → **SQL** tab → paste each file in order → **Go**.
3. Open `/admin/login` with `ADMIN_PASSWORD` → `/admin/setup` to create the first Admin.
4. Seed creates house store id 1 (`SyloTea`) and assigns every product to it. Assign a manager to that store (or create a new store) from `/admin/managers`.
5. Admin users / passwords are **not** seeded (create via `/admin/setup`). Historical `catalog_change_requests` and junk test category `mouse-g` are omitted.

## What was removed (v1 incremental path)

These are **gone** on purpose — they only made sense when upgrading a live DB that predates sale_channel / admin users:

- `004_sale_channel.sql` (ALTER ADD COLUMN)
- `005_admin_users.sql` (CREATE IF NOT EXISTS + ALTER orders)
- Drizzle Kit dumps (`0000_*.sql`, `0001_*.sql`) — generator artifacts, not the phpMyAdmin source of truth

Schema TypeScript source of truth: [`../schema.ts`](../schema.ts).

## Existing production DB

If you already run v1 production MySQL, **do not** re-run `001_schema.sql` (it `DROP`s tables). Keep using the live DB as-is; is schema-compatible with the final v1 shape.
