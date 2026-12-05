import { eq } from "drizzle-orm";
import { db } from "@/shared/db/client";
import { products } from "@/shared/db/schema";
import type { AdminRole } from "@/shared/db/schema";
import { can } from "@/modules/admin/permissions";
import { writeAudit, type AuditMeta } from "@/modules/admin/audit";
import { getStoreById } from "@/modules/admin/repository";

export async function assignProductOwner(
  input: {
    productId: number;
    storeId: number;
    previousStoreId: number | null;
  },
  actor: { id: number; role: AdminRole | "bootstrap"; username: string },
  meta?: AuditMeta,
): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
  if (!can(actor.role, "products.assign_owner")) {
    await writeAudit({
      actorId: actor.id || null,
      actorRole: actor.role,
      actorUsername: actor.username,
      action: "product.owner.assign",
      entityType: "product",
      entityId: String(input.productId),
      status: "denied",
      meta,
    }).catch(() => undefined);
    return { ok: false, error: "Only an admin can assign a product to a store.", status: 403 };
  }

  if (input.previousStoreId === input.storeId) return { ok: true };

  const store = await getStoreById(input.storeId);
  if (!store) return { ok: false, error: "Store not found.", status: 404 };

  const [result] = await db
    .update(products)
    .set({ owner_store_id: store.id, updated_at: new Date() })
    .where(eq(products.id, input.productId));
  if ((result as { affectedRows: number }).affectedRows < 1) {
    return { ok: false, error: "Product not found.", status: 404 };
  }

  await writeAudit({
    actorId: actor.id,
    actorRole: actor.role,
    actorUsername: actor.username,
    action: "product.owner.assign",
    entityType: "product",
    entityId: String(input.productId),
    oldValues: { ownerStoreId: input.previousStoreId },
    newValues: { ownerStoreId: store.id, storeName: store.name },
    status: "success",
    meta,
  });

  return { ok: true };
}
