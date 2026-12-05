# Deprecated flat `lib/`

V2 business logic lives in `src/modules/*` and shared helpers in `src/shared/*`.

`src/lib/db/queries.ts` is a thin re-export of `@/shared/db/queries` for any leftover imports. Prefer domain repositories.
