/**
 * Admin repository — admin users and catalog change requests.
 */
import { db } from "@/shared/db/client";
import {
  admin_users,
  catalog_change_requests,
  stores,
} from "@/shared/db/schema";
import type {
  AdminRole,
  AdminUser,
  Store,
  StoreType,
  ChangeRequestEntity,
  ChangeRequestAction,
  ChangeRequestKind,
  ChangeRequestStatus,
  CatalogChangeRequest,
} from "@/shared/db/schema";
import {
  eq,
  and,
  desc,
  count,
  inArray,
  asc,
} from "drizzle-orm";

/* ════════════════════════════════════════════════════════════════════
   Admin users
   ════════════════════════════════════════════════════════════════════ */

export async function hasActiveSuperAdmin(): Promise<boolean> {
  const [row] = await db
    .select({ n: count() })
    .from(admin_users)
    .where(and(eq(admin_users.role, "admin"), eq(admin_users.is_active, true)));
  return Number(row?.n ?? 0) > 0;
}

export async function getAdminUserById(id: number): Promise<AdminUser | null> {
  const [row] = await db
    .select()
    .from(admin_users)
    .where(eq(admin_users.id, id))
    .limit(1);
  return row ?? null;
}

export async function getAdminUserByUsername(
  username: string,
): Promise<AdminUser | null> {
  const [row] = await db
    .select()
    .from(admin_users)
    .where(eq(admin_users.username, username.toLowerCase()))
    .limit(1);
  return row ?? null;
}

export async function listAdminUsers(): Promise<AdminUser[]> {
  return db.select().from(admin_users).orderBy(asc(admin_users.created_at));
}

/** Admin ⇒ no store; manager/staff ⇒ store required (MariaDB cannot CHECK this with the FK). */
export function assertAdminStoreInvariant(
  role: AdminRole,
  storeId: number | null | undefined,
): void {
  if (role === "admin") {
    if (storeId != null) {
      throw new Error("Admin users must not have a store_id.");
    }
    return;
  }
  if (storeId == null) {
    throw new Error(`${role} users require a store_id.`);
  }
}

export async function createAdminUser(input: {
  name: string;
  username: string;
  passwordHash: string;
  role: AdminRole;
  storeId?: number | null;
  createdBy?: number | null;
}): Promise<number> {
  const storeId = input.storeId ?? null;
  assertAdminStoreInvariant(input.role, storeId);
  const [result] = await db.insert(admin_users).values({
    name: input.name,
    username: input.username.toLowerCase(),
    password_hash: input.passwordHash,
    role: input.role,
    store_id: storeId,
    is_active: true,
    created_by: input.createdBy ?? null,
  });
  return (result as { insertId: number }).insertId;
}

export async function updateAdminUserPassword(
  id: number,
  passwordHash: string,
): Promise<boolean> {
  const [result] = await db
    .update(admin_users)
    .set({ password_hash: passwordHash, updated_at: new Date() })
    .where(eq(admin_users.id, id));
  return (result as { affectedRows: number }).affectedRows > 0;
}

export async function setAdminUserActive(
  id: number,
  isActive: boolean,
): Promise<boolean> {
  const [result] = await db
    .update(admin_users)
    .set({ is_active: isActive, updated_at: new Date() })
    .where(eq(admin_users.id, id));
  return (result as { affectedRows: number }).affectedRows > 0;
}

export async function setStaffOnlineOrdersGrant(
  id: number,
  canManageOnlineOrders: boolean,
): Promise<boolean> {
  const [result] = await db
    .update(admin_users)
    .set({
      can_manage_online_orders: canManageOnlineOrders,
      updated_at: new Date(),
    })
    .where(and(eq(admin_users.id, id), eq(admin_users.role, "staff")));
  return (result as { affectedRows: number }).affectedRows > 0;
}

export type AdminWithStore = AdminUser & {
  store_name: string | null;
  store_type: StoreType | null;
};

export async function getAdminUserWithStore(id: number): Promise<AdminWithStore | null> {
  const [row] = await db
    .select({
      user: admin_users,
      store_name: stores.name,
      store_type: stores.store_type,
    })
    .from(admin_users)
    .leftJoin(stores, eq(admin_users.store_id, stores.id))
    .where(eq(admin_users.id, id))
    .limit(1);
  if (!row) return null;
  return {
    ...row.user,
    store_name: row.store_name,
    store_type: row.store_type,
  };
}

export async function listUsersByStore(storeId: number): Promise<AdminUser[]> {
  return db
    .select()
    .from(admin_users)
    .where(eq(admin_users.store_id, storeId))
    .orderBy(asc(admin_users.created_at));
}

export async function getStoreById(id: number): Promise<Store | null> {
  const [row] = await db.select().from(stores).where(eq(stores.id, id)).limit(1);
  return row ?? null;
}

export type StoreListRow = {
  id: number;
  name: string;
  store_type: StoreType;
  manager_user_id: number | null;
  manager_name: string | null;
  manager_username: string | null;
  manager_active: boolean | null;
};

export async function listStores(): Promise<StoreListRow[]> {
  const rows = await db
    .select({
      id: stores.id,
      name: stores.name,
      store_type: stores.store_type,
      manager_user_id: stores.manager_user_id,
      manager_name: admin_users.name,
      manager_username: admin_users.username,
      manager_active: admin_users.is_active,
    })
    .from(stores)
    .leftJoin(admin_users, eq(stores.manager_user_id, admin_users.id))
    .orderBy(asc(stores.id));
  return rows;
}

export async function getAdminNamesByIds(
  ids: number[],
): Promise<Map<number, string>> {
  const map = new Map<number, string>();
  if (ids.length === 0) return map;
  const unique = [...new Set(ids.filter((id) => id > 0))];
  if (unique.length === 0) return map;
  const rows = await db
    .select({ id: admin_users.id, name: admin_users.name })
    .from(admin_users)
    .where(inArray(admin_users.id, unique));
  for (const row of rows) map.set(row.id, row.name);
  return map;
}

/* ════════════════════════════════════════════════════════════════════
   Catalog change requests
   ════════════════════════════════════════════════════════════════════ */

export type CatalogChangeRequestWithRequester = CatalogChangeRequest & {
  requester_name: string;
  requester_username: string;
};

export async function createCatalogChangeRequest(input: {
  entity: ChangeRequestEntity;
  action: ChangeRequestAction;
  kind?: ChangeRequestKind;
  targetId?: number | null;
  payload: unknown;
  requestedBy: number;
  parentRequestId?: number | null;
}): Promise<number> {
  const [result] = await db.insert(catalog_change_requests).values({
    entity: input.entity,
    action: input.action,
    kind: input.kind ?? "legacy",
    target_id: input.targetId ?? null,
    payload: JSON.stringify(input.payload),
    parent_request_id: input.parentRequestId ?? null,
    status: "pending",
    requested_by: input.requestedBy,
  });
  return (result as { insertId: number }).insertId;
}

export async function getCatalogChangeRequestById(
  id: number,
): Promise<CatalogChangeRequest | null> {
  const [row] = await db
    .select()
    .from(catalog_change_requests)
    .where(eq(catalog_change_requests.id, id))
    .limit(1);
  return row ?? null;
}

export async function listCatalogChangeRequests(opts: {
  entity?: ChangeRequestEntity;
  status?: ChangeRequestStatus;
  requestedBy?: number;
  limit?: number;
}): Promise<CatalogChangeRequestWithRequester[]> {
  const conditions = [];
  if (opts.entity) conditions.push(eq(catalog_change_requests.entity, opts.entity));
  if (opts.status) conditions.push(eq(catalog_change_requests.status, opts.status));
  if (opts.requestedBy !== undefined) {
    conditions.push(eq(catalog_change_requests.requested_by, opts.requestedBy));
  }

  const rows = await db
    .select({
      request: catalog_change_requests,
      requester_name: admin_users.name,
      requester_username: admin_users.username,
    })
    .from(catalog_change_requests)
    .innerJoin(admin_users, eq(catalog_change_requests.requested_by, admin_users.id))
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(catalog_change_requests.created_at))
    .limit(opts.limit ?? 100);

  return rows.map((r) => ({
    ...r.request,
    requester_name: r.requester_name,
    requester_username: r.requester_username,
  }));
}

export async function countPendingChangeRequests(): Promise<{
  product: number;
  category: number;
  stock: number;
  total: number;
}> {
  const rows = await db
    .select({
      entity: catalog_change_requests.entity,
      n: count(),
    })
    .from(catalog_change_requests)
    .where(eq(catalog_change_requests.status, "pending"))
    .groupBy(catalog_change_requests.entity);

  const counts = { product: 0, category: 0, stock: 0, total: 0 };
  for (const row of rows) {
    const n = Number(row.n);
    if (row.entity === "product") counts.product = n;
    else if (row.entity === "category") counts.category = n;
    else if (row.entity === "stock") counts.stock = n;
    counts.total += n;
  }
  return counts;
}

export async function countPendingForTarget(
  entity: ChangeRequestEntity,
  targetId: number,
): Promise<number> {
  const [row] = await db
    .select({ n: count() })
    .from(catalog_change_requests)
    .where(
      and(
        eq(catalog_change_requests.entity, entity),
        eq(catalog_change_requests.target_id, targetId),
        eq(catalog_change_requests.status, "pending"),
      ),
    );
  return Number(row?.n ?? 0);
}

export async function markCatalogChangeRequest(
  id: number,
  status: "approved" | "rejected" | "withdrawn",
  reviewedBy: number,
  reviewNote?: string | null,
): Promise<boolean> {
  const [result] = await db
    .update(catalog_change_requests)
    .set({
      status,
      reviewed_by: reviewedBy,
      review_note: reviewNote ?? null,
      reviewed_at: new Date(),
    })
    .where(
      and(
        eq(catalog_change_requests.id, id),
        eq(catalog_change_requests.status, "pending"),
      ),
    );
  return (result as { affectedRows: number }).affectedRows > 0;
}

/** Mark a pending product edit/publish as withdrawn (keeps history). */
export async function withdrawCatalogChangeRequest(
  id: number,
  actorId: number,
): Promise<boolean> {
  return markCatalogChangeRequest(id, "withdrawn", actorId, "Withdrawn by requester");
}

/** Staff cancels their own pending legacy request (delete) or withdraws typed ones. */
export async function cancelCatalogChangeRequest(
  id: number,
  requestedBy: number,
): Promise<boolean> {
  const existing = await getCatalogChangeRequestById(id);
  if (!existing || existing.requested_by !== requestedBy || existing.status !== "pending") {
    return false;
  }
  if (existing.kind !== "legacy") {
    return withdrawCatalogChangeRequest(id, requestedBy);
  }
  const [result] = await db
    .delete(catalog_change_requests)
    .where(
      and(
        eq(catalog_change_requests.id, id),
        eq(catalog_change_requests.requested_by, requestedBy),
        eq(catalog_change_requests.status, "pending"),
      ),
    );
  return (result as { affectedRows: number }).affectedRows > 0;
}

