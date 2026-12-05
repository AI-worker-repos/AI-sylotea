/**
 * Append-only audit writer. There is no update or delete function.
 * MySQL triggers on audit_log reject UPDATE and DELETE.
 */
import { db } from "@/shared/db/client";
import { audit_log } from "@/shared/db/schema";
import type { AuditStatus } from "@/shared/db/schema";

export type AuditMeta = {
  ip: string | null;
  userAgent: string | null;
};

export type AuditEntry = {
  actorId: number | null;
  actorRole: string;
  actorUsername: string;
  action: string;
  entityType: string;
  entityId?: string | null;
  oldValues?: Record<string, unknown> | null;
  newValues?: Record<string, unknown> | null;
  status: AuditStatus;
  meta?: AuditMeta;
};

export function auditMetaFrom(headers: Headers): AuditMeta {
  const forwarded = headers.get("x-forwarded-for");
  const ip =
    forwarded?.split(",")[0]?.trim() ||
    headers.get("x-real-ip")?.trim() ||
    null;
  const ua = headers.get("user-agent");
  return { ip, userAgent: ua ? ua.slice(0, 255) : null };
}

export function toAuditRow(entry: AuditEntry) {
  return {
    actor_id: entry.actorId,
    actor_role: entry.actorRole,
    actor_username: entry.actorUsername.slice(0, 50),
    action: entry.action,
    entity_type: entry.entityType,
    entity_id: entry.entityId ?? null,
    old_values: entry.oldValues ?? null,
    new_values: entry.newValues ?? null,
    ip_address: entry.meta?.ip ?? null,
    user_agent: entry.meta?.userAgent ?? null,
    status: entry.status,
  };
}

/** Values stored when a manager account and its store are created. Password is never included. */
export function managerCreatedAudit(input: {
  userId: number;
  username: string;
  name: string;
  storeId: number;
  storeName: string;
  storeType: string;
}) {
  return {
    action: "manager.create",
    entityType: "store",
    entityId: String(input.storeId),
    newValues: {
      userId: input.userId,
      username: input.username,
      name: input.name,
      storeId: input.storeId,
      storeName: input.storeName,
      storeType: input.storeType,
    },
  };
}

export async function writeAudit(entry: AuditEntry): Promise<void> {
  await db.insert(audit_log).values(toAuditRow(entry));
}
