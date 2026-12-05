import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import {
  listCatalogChangeRequests,
  countPendingChangeRequests,
} from "@/shared/db/queries";
import {
  requireAdmin,
  isSuperAdmin,
  isManager,
} from "@/modules/admin/auth";
import {
  CHANGE_REQUEST_ENTITIES,
  CHANGE_REQUEST_STATUSES,
} from "@/shared/db/schema";
import { getProductById } from "@/modules/catalog/repository";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (
    auth.admin.kind !== "user" ||
    (!isSuperAdmin(auth.admin) && !isManager(auth.admin))
  ) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const { searchParams } = request.nextUrl;
  const entityParam = searchParams.get("entity");
  const statusParam = searchParams.get("status") ?? "pending";
  const mine = searchParams.get("mine") === "1";

  const entityParse = entityParam
    ? z.enum(CHANGE_REQUEST_ENTITIES).safeParse(entityParam)
    : null;
  if (entityParam && !entityParse?.success) {
    return NextResponse.json({ error: "Invalid entity." }, { status: 400 });
  }

  const statusParse = z.enum(CHANGE_REQUEST_STATUSES).safeParse(statusParam);
  if (!statusParse.success) {
    return NextResponse.json({ error: "Invalid status." }, { status: 400 });
  }

  const requestedBy =
    mine
      ? auth.admin.id
      : undefined;

  try {
    let requests = await listCatalogChangeRequests({
      entity: entityParse?.success ? entityParse.data : undefined,
      status: statusParse.data,
      requestedBy,
      limit: 100,
    });

    // Managers only see own-store product/stock requests (and their own category requests).
    if (isManager(auth.admin) && auth.admin.storeId != null) {
      const storeId = auth.admin.storeId;
      const filtered = [];
      for (const r of requests) {
        if (r.entity === "category") {
          if (r.requested_by === auth.admin.id) filtered.push(r);
          continue;
        }
        if (r.target_id == null) continue;
        if (r.entity === "stock" || r.entity === "product") {
          const product = await getProductById(r.target_id).catch(() => null);
          if (product && product.owner_store_id === storeId) filtered.push(r);
        }
      }
      requests = filtered;
    }

    const counts = isSuperAdmin(auth.admin)
      ? await countPendingChangeRequests()
      : { product: 0, category: 0, stock: 0, total: 0 };

    const safeRequests = requests.map((r) => ({
      ...r,
      created_at:
        r.created_at instanceof Date
          ? r.created_at.toISOString()
          : r.created_at,
      reviewed_at:
        r.reviewed_at instanceof Date
          ? r.reviewed_at.toISOString()
          : r.reviewed_at,
      payload:
        typeof r.payload === "string"
          ? r.payload
          : JSON.stringify(r.payload ?? {}),
    }));

    return NextResponse.json({ requests: safeRequests, counts });
  } catch (err) {
    console.error("[admin/change-requests GET]", err);
    return NextResponse.json({ error: "Failed to load requests." }, { status: 500 });
  }
}
