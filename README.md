# SyloTea 

**Taste The Tradition** — premium Sylheti tea and traditional pantry staples, sold online across Bangladesh.

| | |
|---|---|
| **Production** | [https://www.sylotea.com](https://www.sylotea.com) |
| **Package** | `sylotea` (clean-architecture rebuild) |
| **Legacy reference** | [`../sylotea`](../sylotea) (v1 — keep until cutover is complete) |

SyloTea is a **Cash on Delivery (COD)** ecommerce storefront plus staff admin panel for a family business based in Sylhet. There is **no payment gateway**. Catalog, stock, online orders, offline (in-store) sales, invoices, and multi-user admin approvals all run on MySQL hosted with the Node app on cPanel.

This package preserves the **same design and product behaviour** as v1, rebuilt as a **domain modular monolith** so the codebase is easier to navigate, review, and extend.

---

## Features

### Storefront (customers)

- Home, shop (category filters), product detail, cart, checkout
- **COD only** — server re-prices every order from the database (client prices are ignored)
- Zone-based delivery charges with free delivery above ৳3,000
- Order confirmation emails (customer + admin) via Resend
- Auto-generated COD invoice PDF (stored on `img.sylotea.com`)
- Order tracking by reference + phone
- Contact form (EmailJS), WhatsApp FAB, policy pages
- Mobile-first BD UX (Merienda + Open Sans, green brand palette)

### Admin panel (`/admin`)

| Area | Capabilities |
|---|---|
| **Dashboard** | Online / offline sales stats, unpaid COD, low stock, recent sales |
| **Orders** | List/filter/paginate online COD orders; status updates; invoice regenerate/download; receipt upload marks paid (Super Admin) |
| **Offline sales** | Record in-store sales; list/filter/paginate; detail reuses order view |
| **Products / categories** | CRUD + image upload to `img.sylotea.com` |
| **Stock** | Per-variant availability + quantity (`null` = uncounted / always in stock) |
| **Team** | Super Admin creates staff, activate/deactivate, reset passwords |
| **Change requests** | Staff catalog/stock edits go pending; Super Admin reviews a **human-readable preview** then approve/reject |

**Roles**

- **Super Admin** — full access; catalog writes apply immediately; approves staff requests; marks online orders paid
- **Staff** — orders, offline sales, status updates; catalog/stock changes require Super Admin approval

---

## Tech stack

| Layer | Choice |
|---|---|
| Framework | Next.js 16 (App Router), React 19, TypeScript |
| Styling | Tailwind CSS 4 — brand tokens in `src/app/globals.css` |
| Cart | Zustand + `localStorage` (client-only; server always re-prices) |
| Database | MySQL (cPanel) + Drizzle ORM + mysql2 (`timezone: +06:00`) |
| Validation | Zod |
| Email | Resend (orders) · EmailJS (contact) |
| Invoices | `@react-pdf/renderer` → private files on `img.sylotea.com` |
| Auth | HMAC HttpOnly admin session cookie (`src/proxy.ts`) |
| Tests | Vitest |
| Deploy | cPanel Node.js (Passenger) · Next `output: "standalone"` ZIP |

**Intentionally not used:** payment gateways, Prisma, Redux, React Query, CMS.

---

## Architecture

Business logic lives in **domain modules**. Next.js `app/` routes are thin HTTP/UI adapters.

```
src/
├── app/                    # Pages + API route handlers (thin)
│   ├── (storefront)/       # Customer site (force-dynamic layout)
│   ├── admin/              # Login, setup, dashboard panel
│   └── api/                # Public + admin JSON endpoints
├── modules/
│   ├── catalog/            # Categories, products, variants, shop UI
│   ├── cart/               # Cart store + cart UI
│   ├── orders/             # placeOrder / recordOfflineSale, order repo, checkout UI
│   ├── customers/          # Guest phone identity, register/login, account session
│   ├── returns/            # Return requests, refund reversals, disputes
│   ├── analytics/          # Completed-shipment metrics + unsettled debt
│   ├── stock/              # Stock helpers + repository
│   ├── admin/              # Auth, team, change-request UI, list filters/pagination
│   ├── communications/     # Order emails (Resend)
│   └── media/              # Image host client + invoice PDF pipeline
├── shared/
│   ├── db/                 # Client, schema, migrations, seed
│   ├── config/             # env.server, site, delivery, BD locations
│   ├── lib/                # money, totals, seo, datetime, rate-limit
│   └── ui/                 # Shared primitives + LocalDateTime
└── components/             # Cross-cutting presentation (home, layout, seo)
```

**Rules of thumb**

1. Domain **repositories** own table access for their area.
2. **Use cases** (e.g. `modules/orders/place-order.ts`) own business flow; route handlers only adapt HTTP.
3. Prefer `@/modules/<domain>/…` imports over the compatibility barrel `@/shared/db/queries`.
4. Secrets only via `shared/config/env.server.ts` (computed `process.env[key]` — avoids client inlining).

More detail: [`ARCHITECTURE.md`](ARCHITECTURE.md) · agent conventions: [`AGENTS.md`](AGENTS.md).

---

## Customer order flow

```text
Browse → Cart (Zustand) → Checkout (guest or signed-in /account)
       → POST /api/orders
            · honeypot + IP rate limit
            · Zod validate + customer attach (findOrCreateByPhone)
            · signed-in: lock contact fields to session
            · reprice from MySQL (ignore client prices)
            · split shipments + store delivery rates + commission snapshot
            · stock check/deduct
            · insert order + shipments + lines (sale_channel=online)
            · Resend emails
            · invoice PDF → img.sylotea.com (best-effort)
       → /checkout/success (sessionStorage summary + track link)
Account → /account/orders · /account/returns (delivered shipments)
```

Offline counter sales use `POST /api/admin/offline-sales` → `recordOfflineSale` (paid/delivered, no emails).

---

## Database

### Fresh install (phpMyAdmin)

Canonical SQL: [`src/shared/db/migrations/`](src/shared/db/migrations/)

| Order | File | Required | Purpose |
|---|---|---|---|
| 1 | `001_schema.sql` | Yes | Full final schema (drops + creates all tables) |
| 2 | `002_catalog_seed.sql` | Yes | Live catalog (12 categories, 44 products + variants), house store, permissions, delivery rates |
| 3 | `003_demo_orders.sql` | No | Optional demo guests/orders/shipments from v1 dump — skip on production |

```text
001_schema.sql → 002_catalog_seed.sql → (optional) 003_demo_orders.sql
```

Then open `/admin/login` with `ADMIN_PASSWORD` → `/admin/setup` to create the first Super Admin.

Schema TypeScript source of truth: `src/shared/db/schema.ts`.  
Optional programmatic seed: `npx tsx src/shared/db/seed.ts`.

> **Production warning:** `001_schema.sql` **drops** tables. Do not run it against a live DB that already has data. is compatible with the final v1 schema shape — point env at the existing database instead.

### Core tables

`categories` · `products` · `product_variants` · `orders` · `order_lines` · `admin_users` · `catalog_change_requests`

---

## Local development

```bash
cd sylotea
cp .env.local.example .env.local   # fill real values (or copy from ../sylotea)
npm install
npm run dev                        # http://localhost:3000
```

| Script | Purpose |
|---|---|
| `npm run dev` | Next.js development server |
| `npm run build` | Production build |
| `npm start` | Run production server locally |
| `npm test` | Vitest |
| `npm run lint` | ESLint |

Typecheck: `npx tsc --noEmit`.

---

## Environment variables

Copy [`.env.local.example`](.env.local.example). On cPanel, set the same keys on the Node.js app.

| Variable | Purpose |
|---|---|
| `DB_HOST`, `DB_USER`, `DB_PASS`, `DB_NAME` | MySQL |
| `ADMIN_PASSWORD` | Bootstrap / shared gate until Super Admin exists |
| `ADMIN_SESSION_SECRET` | HMAC cookie secret (32+ random chars) |
| `CUSTOMER_SESSION_SECRET` | HMAC for `customer_session` (prefer dedicated; falls back to admin secret) |
| `IMG_API_KEY` | `img.sylotea.com` uploads / signed downloads |
| `RESEND_API_KEY`, `ORDER_FROM_EMAIL`, `ORDER_ADMIN_EMAIL` | Order emails |
| `EMAILJS_*` | Contact form only |
| `BASE_PATH` | **Production (sylotea.com root):** leave unset/empty. Staging subpath only (e.g. `/beta`) |

Generate `ADMIN_SESSION_SECRET` (32+ random chars) with either:

```powershell
-join ((48..57 + 65..90 + 97..122) | Get-Random -Count 48 | ForEach-Object {[char]$_})
```

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Never commit `.env.local`.

---

## Delivery zones

Configured in `src/shared/config/delivery.ts`. Always use `computeDeliveryCharge()` / `computeOrderTotals()` from `shared/lib/totals.ts`.

| Zone | Charge | Free threshold |
|---|---|---|
| Sylhet City | ৳60 | ৳3,000+ |
| Sylhet Division | ৳100 | ৳3,000+ |
| Dhaka | ৳120 | ৳3,000+ |
| Chattogram | ৳130 | ৳3,000+ |
| Rest of Bangladesh | ৳150 | ৳3,000+ |

---

## Timezones

- MySQL `DATETIME` is timezone-naive; the pool uses **`+06:00`** (Bangladesh).
- Admin list timestamps show **BD time (GMT+6)** with an explicit label.
- Customer-facing dates use the browser’s local timezone after load (`LocalDateTime`).

---

## Deployment (cPanel)

1. Ensure production Node env has **no** leftover `BASE_PATH=/beta`.
2. Build a standalone ZIP:

   ```powershell
   .\make-deploy-zip.ps1
   ```

   or `./make-deploy-zip.sh` on Unix.

3. Upload/extract on the cPanel Node app, set env vars, restart.
4. Smoke-test storefront + admin against the intended MySQL database.

Storefront layout stays `force-dynamic` so category chrome is loaded at **request time** (builds without MySQL must not bake empty nav into the ZIP). The deploy script verifies that contract.

Cutover checklist: [`PARITY.md`](PARITY.md) · go-live notes: [`CUTOVER.md`](CUTOVER.md).

---

## Important product rules

- **No payment gateway** unless explicitly requested later.
- **Never trust client prices** — `/api/orders` and offline sales reprice from DB.
- Public POSTs that write data use **rate limits** + **honeypot** where applicable.
- Brand: green primary, Merienda (headings) + Open Sans (body), mobile-first.
- Prefer practical clarity over heavy animation or dashboard clutter on the storefront.

---

## Related docs

| Doc | Contents |
|---|---|
| [`ARCHITECTURE.md`](ARCHITECTURE.md) | Module layout and engineering rules |
| [`AGENTS.md`](AGENTS.md) | Conventions for AI/human contributors |
| [`src/shared/db/migrations/README.md`](src/shared/db/migrations/README.md) | Fresh DB install order |
| [`PARITY.md`](PARITY.md) | V1 → feature checklist |
| [`CUTOVER.md`](CUTOVER.md) | Production cutover / rollback notes |

---

## License

Private — SyloTea / Digital Way Business. All rights reserved.
