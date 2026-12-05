import { db } from "@/shared/db/client";
import { admin_users, stores, audit_log } from "@/shared/db/schema";
import type { StoreType } from "@/shared/db/schema";
import { eq } from "drizzle-orm";
import { hashPassword } from "@/modules/admin/password";
import { can } from "@/modules/admin/permissions";
import { managerCreatedAudit, toAuditRow, writeAudit, type AuditMeta } from "@/modules/admin/audit";
import { getAdminUserByUsername, getStoreById } from "@/modules/admin/repository";

export type CreateManagerInput = {
  name: string;
  username: string;
  password: string;
  storeName?: string;
  storeType?: StoreType;
  /** Assign this manager to a store that does not have one yet. */
  existingStoreId?: number | null;
};

export type CreateManagerActor = {
  id: number;
  role: "admin" | "manager" | "staff" | "bootstrap";
  username: string;
};

export async function createManager(
  input: CreateManagerInput,
  actor: CreateManagerActor,
  meta?: AuditMeta,
): Promise<{ ok: true; userId: number; storeId: number } | { ok: false; error: string; status: number }> {
  if (!can(actor.role, "managers.create") || actor.role !== "admin") {
    await writeDenied(actor, meta);
    return { ok: false, error: "Only an admin can create a manager.", status: 403 };
  }

  const username = input.username.trim().toLowerCase();
  const name = input.name.trim();
  if (name.length < 2 || name.length > 100) {
    return { ok: false, error: "Enter a name between 2 and 100 characters.", status: 400 };
  }

  const existing = await getAdminUserByUsername(username);
  if (existing) {
    return { ok: false, error: "That username is already taken.", status: 409 };
  }

  const passwordHash = await hashPassword(input.password);

  if (input.existingStoreId) {
    const store = await getStoreById(input.existingStoreId);
    if (!store) return { ok: false, error: "Store not found.", status: 404 };
    if (store.manager_user_id) {
      return { ok: false, error: "That store already has a manager.", status: 409 };
    }
    const created = await db.transaction(async (tx) => {
      const [userResult] = await tx.insert(admin_users).values({
        name,
        username,
        password_hash: passwordHash,
        role: "manager",
        store_id: store.id,
        is_active: true,
        created_by: actor.id,
      });
      const userId = (userResult as { insertId: number }).insertId;
      await tx
        .update(stores)
        .set({ manager_user_id: userId, updated_at: new Date() })
        .where(eq(stores.id, store.id));
      const audit = managerCreatedAudit({
        userId,
        username,
        name,
        storeId: store.id,
        storeName: store.name,
        storeType: store.store_type,
      });
      await tx.insert(audit_log).values(
        toAuditRow({
          actorId: actor.id,
          actorRole: actor.role,
          actorUsername: actor.username,
          action: audit.action,
          entityType: audit.entityType,
          entityId: audit.entityId,
          newValues: audit.newValues,
          status: "success",
          meta,
        }),
      );
      return { userId, storeId: store.id };
    });
    return { ok: true, ...created };
  }

  const storeName = input.storeName?.trim() ?? "";
  const storeType = input.storeType;
  if (storeName.length < 2 || storeName.length > 100) {
    return { ok: false, error: "Enter a store name between 2 and 100 characters.", status: 400 };
  }
  if (storeType !== "online" && storeType !== "offline" && storeType !== "both") {
    return { ok: false, error: "Choose a store type.", status: 400 };
  }

  const created = await db.transaction(async (tx) => {
    const [storeResult] = await tx.insert(stores).values({
      name: storeName,
      store_type: storeType,
      manager_user_id: null,
    });
    const storeId = (storeResult as { insertId: number }).insertId;
    const [userResult] = await tx.insert(admin_users).values({
      name,
      username,
      password_hash: passwordHash,
      role: "manager",
      store_id: storeId,
      is_active: true,
      created_by: actor.id,
    });
    const userId = (userResult as { insertId: number }).insertId;
    await tx
      .update(stores)
      .set({ manager_user_id: userId, updated_at: new Date() })
      .where(eq(stores.id, storeId));
    const audit = managerCreatedAudit({
      userId,
      username,
      name,
      storeId,
      storeName,
      storeType,
    });
    await tx.insert(audit_log).values(
      toAuditRow({
        actorId: actor.id,
        actorRole: actor.role,
        actorUsername: actor.username,
        action: audit.action,
        entityType: audit.entityType,
        entityId: audit.entityId,
        newValues: audit.newValues,
        status: "success",
        meta,
      }),
    );
    return { userId, storeId };
  });

  return { ok: true, ...created };
}

async function writeDenied(actor: CreateManagerActor, meta?: AuditMeta) {
  await writeAudit({
    actorId: actor.id || null,
    actorRole: actor.role,
    actorUsername: actor.username,
    action: "manager.create",
    entityType: "store",
    status: "denied",
    meta,
  }).catch(() => undefined);
}
