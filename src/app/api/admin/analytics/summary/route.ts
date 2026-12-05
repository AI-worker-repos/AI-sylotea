import { NextRequest, NextResponse } from "next/server";
import {
  requireAdmin,
  isSuperAdmin,
  isManager,
} from "@/modules/admin/auth";
import { can } from "@/modules/admin/permissions";
import { getAnalyticsSummary } from "@/modules/analytics/repository";
import type { SaleChannel } from "@/shared/db/schema";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (auth.admin.kind !== "user") {
    return NextResponse.json({ error: "Finish setup first." }, { status: 403 });
  }

  const sp = request.nextUrl.searchParams;
  const channelParam = sp.get("channel");
  const channel =
    channelParam === "online" || channelParam === "offline"
      ? (channelParam as SaleChannel)
      : undefined;
  const fromSql = sp.has("from") ? sp.get("from") : undefined;
  const toSql = sp.get("to") || undefined;
  // from=all → all-time
  const fromFilter =
    fromSql === "all" ? null : fromSql === undefined ? undefined : fromSql;

  if (isSuperAdmin(auth.admin) && can(auth.admin.role, "analytics.read_all")) {
    const summary = await getAnalyticsSummary({
      channel,
      fromSql: fromFilter,
      toSql,
    });
    return NextResponse.json({ summary, scope: "all" });
  }

  if (
    isManager(auth.admin) &&
    can(auth.admin.role, "analytics.read_own") &&
    auth.admin.storeId
  ) {
    const summary = await getAnalyticsSummary({
      storeId: auth.admin.storeId,
      channel,
      fromSql: fromFilter,
      toSql,
    });
    return NextResponse.json({ summary, scope: "store" });
  }

  return NextResponse.json({ error: "Forbidden." }, { status: 403 });
}
