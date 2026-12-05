/**
 * Seeded role permissions. The same pairs are inserted by 002_catalog_seed.sql.
 * There is no screen for inventing roles.
 */
import type { AdminRole } from "@/shared/db/schema";

export const PERMISSIONS = [
  "managers.create",
  "staff.create",
  "products.read_all",
  "products.read_own",
  "products.assign_owner",
  "products.create_draft",
  "products.submit_publish",
  "products.submit_edit",
  "products.withdraw_edit",
  "products.approve",
  "catalog.write",
  "categories.request",
  "commissions.offer",
  "commissions.respond",
  "stock.update_direct",
  "stock.request",
  "stock.approve_staff",
  "orders.manage",
  "audit.read",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

export const ROLE_PERMISSIONS: Record<AdminRole, readonly Permission[]> = {
  admin: [
    "managers.create",
    "staff.create",
    "products.read_all",
    "products.assign_owner",
    "products.create_draft",
    "products.approve",
    "catalog.write",
    "commissions.offer",
    "stock.update_direct",
    "orders.manage",
    "audit.read",
  ],
  manager: [
    "staff.create",
    "products.read_own",
    "products.create_draft",
    "products.submit_publish",
    "products.submit_edit",
    "products.withdraw_edit",
    "categories.request",
    "commissions.respond",
    "stock.update_direct",
    "stock.approve_staff",
  ],
  staff: ["stock.request", "products.submit_edit"],
};

export function can(
  role: AdminRole | "bootstrap",
  permission: Permission,
): boolean {
  if (role === "bootstrap") return false;
  return ROLE_PERMISSIONS[role].includes(permission);
}

export function resolveStaffStoreId(
  actor: { role: AdminRole | "bootstrap"; storeId: number | null },
  requestedStoreId: number,
): { ok: true; storeId: number } | { ok: false; error: string } {
  if (!can(actor.role, "staff.create")) {
    return { ok: false, error: "You cannot create staff." };
  }
  if (!Number.isInteger(requestedStoreId) || requestedStoreId <= 0) {
    return { ok: false, error: "Choose a store." };
  }
  if (actor.role === "manager") {
    if (!actor.storeId || requestedStoreId !== actor.storeId) {
      return { ok: false, error: "You can only add staff to your own store." };
    }
  }
  return { ok: true, storeId: requestedStoreId };
}
