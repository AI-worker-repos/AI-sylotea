import { NextRequest, NextResponse } from "next/server";
import {
  requireAdmin,
  isSuperAdmin,
  isManager,
} from "@/modules/admin/auth";
import { can } from "@/modules/admin/permissions";
import { getTopProducts } from "@/modules/analytics/repository";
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
  const fromFilter =
    fromSql === "all" ? null : fromSql === undefined ? undefined : fromSql;
  const limit = Math.min(50, Math.max(1, Number(sp.get("limit") ?? 10) || 10));

  if (isSuperAdmin(auth.admin) && can(auth.admin.role, "analytics.read_all")) {
    const products = await getTopProducts({ channel, fromSql: fromFilter }, limit);
    return NextResponse.json({ products });
  }

  if (
    isManager(auth.admin) &&
    can(auth.admin.role, "analytics.read_own") &&
    auth.admin.storeId
  ) {
    const products = await getTopProducts(
      { storeId: auth.admin.storeId, channel, fromSql: fromFilter },
      limit,
    );
    return NextResponse.json({ products });
  }

  return NextResponse.json({ error: "Forbidden." }, { status: 403 });
}
