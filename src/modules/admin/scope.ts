import type { AdminRole } from "@/shared/db/schema";

/** Whether this actor may see a product that belongs to ownerStoreId. */
export function canReadProduct(
  actor: { role: AdminRole | "bootstrap"; storeId: number | null },
  ownerStoreId: number,
): boolean {
  if (actor.role === "admin") return true;
  if (actor.role === "manager" && actor.storeId != null && actor.storeId === ownerStoreId) {
    return true;
  }
  return false;
}
