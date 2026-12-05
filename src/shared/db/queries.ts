/**
 * Compatibility barrel — re-exports domain repositories.
 * Prefer importing from `@/modules/<domain>/repository` in new code.
 */
export * from "@/modules/catalog/repository";
export * from "@/modules/orders/repository";
export * from "@/modules/stock/repository";
export * from "@/modules/admin/repository";
