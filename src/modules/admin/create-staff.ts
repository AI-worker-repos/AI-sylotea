import { hashPassword } from "@/modules/admin/password";
import { resolveStaffStoreId } from "@/modules/admin/permissions";
import { writeAudit, type AuditMeta } from "@/modules/admin/audit";
import {
  createAdminUser,
  getAdminUserByUsername,
  getStoreById,
} from "@/modules/admin/repository";
import type { AdminRole } from "@/shared/db/schema";

export async function createStaff(
  input: { name: string; username: string; password: string; storeId: number },
  actor: { id: number; role: AdminRole | "bootstrap"; username: string; storeId: number | null },
  meta?: AuditMeta,
): Promise<{ ok: true; userId: number } | { ok: false; error: string; status: number }> {
  const resolved = resolveStaffStoreId(actor, input.storeId);
  if (!resolved.ok) {
    await writeAudit({
      actorId: actor.id || null,
      actorRole: actor.role,
      actorUsername: actor.username,
      action: "staff.create",
      entityType: "admin_user",
      status: "denied",
      newValues: { storeId: input.storeId },
      meta,
    }).catch(() => undefined);
    return { ok: false, error: resolved.error, status: 403 };
  }

  const store = await getStoreById(resolved.storeId);
  if (!store) return { ok: false, error: "Store not found.", status: 404 };

  const name = input.name.trim();
  const username = input.username.trim().toLowerCase();
  if (name.length < 2 || name.length > 100) {
    return { ok: false, error: "Enter a name between 2 and 100 characters.", status: 400 };
  }

  const existing = await getAdminUserByUsername(username);
  if (existing) return { ok: false, error: "That username is already taken.", status: 409 };

  const passwordHash = await hashPassword(input.password);
  const userId = await createAdminUser({
    name,
    username,
    passwordHash,
    role: "staff",
    storeId: store.id,
    createdBy: actor.id,
  });

  await writeAudit({
    actorId: actor.id,
    actorRole: actor.role,
    actorUsername: actor.username,
    action: "staff.create",
    entityType: "admin_user",
    entityId: String(userId),
    newValues: {
      userId,
      username,
      name,
      storeId: store.id,
      storeName: store.name,
    },
    status: "success",
    meta,
  });

  return { ok: true, userId };
}
