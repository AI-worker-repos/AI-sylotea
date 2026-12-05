import { NextRequest, NextResponse } from "next/server";
import { requireSuperAdmin } from "@/modules/admin/auth";
import { can } from "@/modules/admin/permissions";
import { getStoreBreakdown } from "@/modules/analytics/repository";
import type { SaleChannel } from "@/shared/db/schema";

export async function GET(request: NextRequest) {
  const auth = await requireSuperAdmin();
  if (auth.error) return auth.error;
  if (auth.admin.kind !== "user" || !can(auth.admin.role, "analytics.read_all")) {
    return NextResponse.json({ error: "Forbidden." }, { status: 403 });
  }

  const sp = request.nextUrl.searchParams;
  const channelParam = sp.get("channel");
  const channel =
    channelParam === "online" || channelParam === "offline"
      ? (channelParam as SaleChannel)
      : undefined;
  const fromSql = sp.has("from") ? sp.get("from") : undefined;
  const fromFilter =
    fromSql === "all" ? null : fromSql === undefined ? undefined : fromSql;

  const stores = await getStoreBreakdown({
    channel,
    fromSql: fromFilter,
    toSql: sp.get("to") || undefined,
  });
  return NextResponse.json({ stores });
}
