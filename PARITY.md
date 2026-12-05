# V1 → Parity Checklist

Use against live reference `../sylotea` before cutover.

## Storefront

- [ ] Home (hero, featured, catalog, trust, contact strip)
- [ ] Shop listing + category filter chips (empty categories hidden)
- [ ] Product detail + add to cart + stock awareness
- [ ] Cart (qty caps, free-delivery progress, COD badge)
- [ ] Checkout (BD locations, honeypot, server reprice)
- [ ] Success / error pages + invoice token download
- [ ] Track order (ref + phone)
- [ ] Contact form (EmailJS)
- [ ] About + delivery/return policies
- [ ] WhatsApp FAB + BackToTop spacing
- [ ] Mobile 375px layouts

## Admin

- [ ] Bootstrap setup + login (HMAC cookie)
- [ ] Dashboard online/offline stats
- [ ] Online orders list/detail/status/cancel stock restore
- [ ] Invoice regenerate + download
- [ ] Receipt upload marks paid (Super Admin)
- [ ] Offline sale create + list
- [ ] Products / categories CRUD + images
- [ ] Stock editor
- [ ] Staff change requests approve/reject
- [ ] Team management (Super Admin)

## Hardening (V2)

- [ ] No god `queries.ts` — split into domain repositories
- [ ] `/api/orders` thin adapter + `placeOrder` use case
- [ ] AGENTS.md matches DB catalog reality
- [ ] Drizzle config points at `shared/db`
- [ ] `npm run build` succeeds
- [ ] `npm test` passes
