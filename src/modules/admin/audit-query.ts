/**
 * Read-only audit log queries (Run 5). Never UPDATE/DELETE.
 */
import { db } from "@/shared/db/client";
import { audit_log } from "@/shared/db/schema";
import type { AuditStatus } from "@/shared/db/schema";
import { and, desc, eq, like, or, sql, count } from "drizzle-orm";

export type AuditListFilter = {
  action?: string;
  entityType?: string;
  actorId?: number;
  status?: AuditStatus;
  fromSql?: string;
  toSql?: string;
  q?: string;
  page?: number;
  pageSize?: number;
};

export async function listAuditLogs(filter: AuditListFilter = {}) {
  const page = Math.max(1, filter.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, filter.pageSize ?? 50));
  const offset = (page - 1) * pageSize;

  const conditions = [];
  if (filter.action) conditions.push(eq(audit_log.action, filter.action));
  if (filter.entityType) {
    conditions.push(eq(audit_log.entity_type, filter.entityType));
  }
  if (filter.actorId) conditions.push(eq(audit_log.actor_id, filter.actorId));
  if (filter.status) conditions.push(eq(audit_log.status, filter.status));
  if (filter.fromSql) {
    conditions.push(sql`${audit_log.created_at} >= ${filter.fromSql}`);
  }
  if (filter.toSql) {
    conditions.push(sql`${audit_log.created_at} <= ${filter.toSql}`);
  }
  const q = filter.q?.trim();
  if (q) {
    const pattern = `%${q}%`;
    conditions.push(
      or(
        like(audit_log.action, pattern),
        like(audit_log.entity_type, pattern),
        like(audit_log.entity_id, pattern),
        like(audit_log.actor_username, pattern),
      )!,
    );
  }

  const where = conditions.length > 0 ? and(...conditions) : undefined;

  const [rows, totalRow] = await Promise.all([
    db
      .select()
      .from(audit_log)
      .where(where)
      .orderBy(desc(audit_log.created_at), desc(audit_log.id))
      .limit(pageSize)
      .offset(offset),
    db.select({ total: count() }).from(audit_log).where(where),
  ]);

  return {
    rows,
    total: totalRow[0]?.total ?? 0,
    page,
    pageSize,
  };
}

export async function countAuditLogs(): Promise<number> {
  const [row] = await db.select({ total: count() }).from(audit_log);
  return row?.total ?? 0;
}

/** Distinct actions for filter dropdowns (bounded). */
export async function listAuditActions(limit = 40): Promise<string[]> {
  const rows = await db
    .selectDistinct({ action: audit_log.action })
    .from(audit_log)
    .orderBy(audit_log.action)
    .limit(limit);
  return rows.map((r) => r.action);
}

export { sql };
