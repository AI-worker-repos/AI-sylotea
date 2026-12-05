/**
 * Manager reviews staff stock update requests (never routed to admin).
 */
import { revalidatePath } from "next/cache";
import { can } from "@/modules/admin/permissions";
import { writeAudit, type AuditMeta } from "@/modules/admin/audit";
import {
  getCatalogChangeRequestById,
  markCatalogChangeRequest,
} from "@/modules/admin/repository";
import { getProductById } from "@/modules/catalog/repository";
import { upsertStockRow } from "@/modules/stock/repository";

type Actor = {
  id: number;
  role: "admin" | "manager" | "staff" | "bootstrap";
  username: string;
  storeId: number | null;
};

export async function reviewStaffStockRequest(
  requestId: number,
  decision: "approve" | "reject",
  actor: Actor,
  reason?: string,
  meta?: AuditMeta,
): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
  if (!can(actor.role, "stock.approve_staff") && actor.role !== "admin") {
    return { ok: false, error: "Only a manager can review stock requests.", status: 403 };
  }

  const request = await getCatalogChangeRequestById(requestId);
  if (
    !request ||
    request.status !== "pending" ||
    request.kind !== "staff_stock_update"
  ) {
    return { ok: false, error: "Stock request not found.", status: 404 };
  }

  let payload: {
    rows: Array<{
      product_id: number;
      variant_label: string;
      stock_qty: number | null;
      is_available: boolean;
    }>;
  };
  try {
    payload = JSON.parse(request.payload) as typeof payload;
  } catch {
    return { ok: false, error: "Invalid stock payload.", status: 400 };
  }

  for (const row of payload.rows) {
    const product = await getProductById(row.product_id);
    if (!product) {
      return { ok: false, error: "Product not found.", status: 404 };
    }
    if (actor.role === "manager" && actor.storeId !== product.owner_store_id) {
      return { ok: false, error: "Not your store's product.", status: 403 };
    }
  }

  if (decision === "reject") {
    await markCatalogChangeRequest(
      requestId,
      "rejected",
      actor.id,
      reason?.trim() || "Rejected",
    );
    await writeAudit({
      actorId: actor.id,
      actorRole: actor.role,
      actorUsername: actor.username,
      action: "stock.request.reject",
      entityType: "stock",
      entityId: String(requestId),
      status: "success",
      meta,
    });
    return { ok: true };
  }

  await Promise.all(
    payload.rows.map((row) =>
      upsertStockRow(row.product_id, row.variant_label, row.stock_qty, row.is_available),
    ),
  );
  await markCatalogChangeRequest(requestId, "approved", actor.id, reason ?? null);

  revalidatePath("/");
  revalidatePath("/shop");
  for (const row of payload.rows) {
    const product = await getProductById(row.product_id);
    if (product?.slug) revalidatePath(`/product/${product.slug}`);
  }

  await writeAudit({
    actorId: actor.id,
    actorRole: actor.role,
    actorUsername: actor.username,
    action: "stock.request.approve",
    entityType: "stock",
    entityId: String(requestId),
    status: "success",
    meta,
  });

  return { ok: true };
}
