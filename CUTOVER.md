# Cutover: sylotea → sylotea

Do **not** cut over until [`PARITY.md`](PARITY.md) is fully checked on a staging host (e.g. beta).

## Preconditions

1. `npm run build` and `npm test` green.
2. Staging deploy ZIP from `make-deploy-zip.ps1` serves storefront + admin against the **same** MySQL DB (schema already compatible).
3. Spot-check: place COD order, track, admin status, offline sale, staff change request.
4. **Production cPanel Node env for sylotea.com:** do **not** set `BASE_PATH` (or set it empty). Remove any leftover `BASE_PATH=/beta` from the beta app config. `site.url` is already `https://www.sylotea.com`.

## Steps

1. Take a DB backup (phpMyAdmin / mysqldump).
2. Deploy standalone ZIP to a new Node app path or swap after freeze.
3. Point DNS / document root only after smoke tests.
4. Keep `../sylotea` zip as rollback for 1–2 weeks.

## Rollback

Redeploy the last known-good `sylotea` standalone ZIP; DB schema was not intentionally migrated away from v1.
