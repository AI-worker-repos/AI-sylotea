import { NextRequest, NextResponse } from "next/server";
import { requireSuperAdmin } from "@/modules/admin/auth";
import { can } from "@/modules/admin/permissions";
import {
  listAuditLogs,
  listAuditActions,
} from "@/modules/admin/audit-query";
import type { AuditStatus } from "@/shared/db/schema";

export async function GET(request: NextRequest) {
  const auth = await requireSuperAdmin();
  if (auth.error) return auth.error;
  if (auth.admin.kind !== "user" || !can(auth.admin.role, "audit.read")) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const sp = request.nextUrl.searchParams;
  const statusParam = sp.get("status");
  const status =
    statusParam === "success" ||
    statusParam === "failed" ||
    statusParam === "denied"
      ? (statusParam as AuditStatus)
      : undefined;

  const [result, actions] = await Promise.all([
    listAuditLogs({
      action: sp.get("action") || undefined,
      entityType: sp.get("entityType") || undefined,
      actorId: sp.get("actorId") ? Number(sp.get("actorId")) : undefined,
      status,
      fromSql: sp.get("from") || undefined,
      toSql: sp.get("to") || undefined,
      q: sp.get("q") || undefined,
      page: Number(sp.get("page") ?? 1) || 1,
      pageSize: Number(sp.get("pageSize") ?? 50) || 50,
    }),
    listAuditActions(),
  ]);

  return NextResponse.json({
    ...result,
    actions,
  });
}
