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
  "delivery.manage_own",
  "orders.manage",
  "orders.read_own_shipments",
  "orders.update_own_shipments",
  "offline.record",
  "returns.manage_own",
  "returns.resolve_disputes",
  "customers.read_all",
  "audit.read",
  "analytics.read_all",
  "analytics.read_own",
  "commissions.settle",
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
    "delivery.manage_own",
    "orders.manage",
    "offline.record",
    "returns.resolve_disputes",
    "customers.read_all",
    "audit.read",
    "analytics.read_all",
    "commissions.settle",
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
    "delivery.manage_own",
    "orders.read_own_shipments",
    "orders.update_own_shipments",
    "offline.record",
    "returns.manage_own",
    "analytics.read_own",
  ],
  staff: [
    "stock.request",
    "products.submit_edit",
    "offline.record",
  ],
};

export function can(
  role: AdminRole | "bootstrap",
  permission: Permission,
): boolean {
  if (role === "bootstrap") return false;
  return ROLE_PERMISSIONS[role].includes(permission);
}

/**
 * Staging uploads write only to the image host (no live catalog row).
 * Admins (catalog.write) and managers (products.create_draft) need this for
 * ProductForm create-with-image; staff must not gain a free catalog write path.
 */
export function canStageCatalogImage(
  role: AdminRole | "bootstrap",
): boolean {
  return can(role, "catalog.write") || can(role, "products.create_draft");
}

/** Staff online-order access needs the per-user flag in addition to role. */
export function canAccessOnlineShipments(actor: {
  role: AdminRole | "bootstrap";
  canManageOnlineOrders?: boolean;
}): boolean {
  if (actor.role === "admin") return can(actor.role, "orders.manage");
  if (actor.role === "manager") return can(actor.role, "orders.read_own_shipments");
  if (actor.role === "staff") {
    return Boolean(actor.canManageOnlineOrders);
  }
  return false;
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
