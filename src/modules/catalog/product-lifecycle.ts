/**
 * Product publish / edit state machine (Run 2).
 *
 * States: draft → pending_publish → live|rejected_publish
 *         live → edit_pending → live (approve/withdraw) | suspended (reject)
 *         suspended → edit_pending (resubmit) → live|suspended
 */
import { revalidatePath } from "next/cache";
import { db } from "@/shared/db/client";
import { products } from "@/shared/db/schema";
import type { PublishState } from "@/shared/db/schema";
import { eq } from "drizzle-orm";
import { can } from "@/modules/admin/permissions";
import { writeAudit, type AuditMeta } from "@/modules/admin/audit";
import { canReadProduct } from "@/modules/admin/scope";
import {
  countPendingForTarget,
  createCatalogChangeRequest,
  getCatalogChangeRequestById,
  listCatalogChangeRequests,
  markCatalogChangeRequest,
  withdrawCatalogChangeRequest,
} from "@/modules/admin/repository";
import { hasAcceptedCommission } from "@/modules/admin/commissions/channel-gate";
import {
  createProduct,
  getProductById,
  updateProduct,
  upsertVariants,
  type CreateProductInput,
  type ProductWithVariants,
} from "@/modules/catalog/repository";
import { isActiveForPublishState } from "@/modules/catalog/sellability";
import { catalog_change_requests } from "@/shared/db/schema";

export type LifecycleActor = {
  id: number;
  role: "admin" | "manager" | "staff" | "bootstrap";
  username: string;
  storeId: number | null;
};

type Fail = { ok: false; error: string; status: number };
type OkId = { ok: true; productId: number; requestId?: number };

function fail(error: string, status: number): Fail {
  return { ok: false, error, status };
}

export type ProductSnapshot = {
  slug: string;
  name: string;
  description: string | null;
  category_slug: string;
  image_url: string;
  image_path: string | null;
  is_featured: boolean;
  sort_order: number;
  variants: Array<{ label: string; price: number; sort_order: number }>;
};

export function snapshotFromProduct(p: ProductWithVariants): ProductSnapshot {
  return {
    slug: p.slug,
    name: p.name,
    description: p.description,
    category_slug: p.category_slug,
    image_url: p.image_url,
    image_path: p.image_path,
    is_featured: p.is_featured,
    sort_order: p.sort_order,
    variants: p.variants.map((v) => ({
      label: v.label,
      price: v.price,
      sort_order: v.sort_order,
    })),
  };
}

async function setPublishState(
  productId: number,
  state: PublishState,
  extra?: {
    snapshot?: ProductSnapshot | null;
    rejectionReason?: string | null;
  },
): Promise<void> {
  const set: Record<string, unknown> = {
    publish_state: state,
    is_active: isActiveForPublishState(state),
    updated_at: new Date(),
  };
  if (extra && "snapshot" in extra) {
    set.last_approved_snapshot = extra.snapshot;
  }
  if (extra && "rejectionReason" in extra) {
    set.rejection_reason = extra.rejectionReason;
  }
  await db.update(products).set(set).where(eq(products.id, productId));
}

async function revalidateProduct(slug: string) {
  revalidatePath("/");
  revalidatePath("/shop");
  revalidatePath(`/product/${slug}`);
  revalidatePath("/", "layout");
}

export async function createDraftProduct(
  input: CreateProductInput & {
    variants: Array<{ label: string; price: number; sort_order: number }>;
  },
  actor: LifecycleActor,
  meta?: AuditMeta,
): Promise<OkId | Fail> {
  if (!can(actor.role, "products.create_draft")) {
    return fail("You cannot create products.", 403);
  }
  if (actor.role === "manager") {
    if (!actor.storeId || input.owner_store_id !== actor.storeId) {
      return fail("You can only create drafts for your own store.", 403);
    }
  }

  const productId = await createProduct({
    ...input,
    publish_state: "draft",
    is_active: false,
  });
  await upsertVariants(productId, input.variants);

  await writeAudit({
    actorId: actor.id,
    actorRole: actor.role,
    actorUsername: actor.username,
    action: "product.draft.create",
    entityType: "product",
    entityId: String(productId),
    newValues: { slug: input.slug, ownerStoreId: input.owner_store_id },
    status: "success",
    meta,
  });

  return { ok: true, productId };
}

export async function submitFirstPublish(
  productId: number,
  actor: LifecycleActor,
  meta?: AuditMeta,
): Promise<OkId | Fail> {
  if (!can(actor.role, "products.submit_publish")) {
    return fail("You cannot submit products for publish.", 403);
  }

  const product = await getProductById(productId);
  if (!product) return fail("Product not found.", 404);
  if (
    !canReadProduct(
      { role: actor.role, storeId: actor.storeId },
      product.owner_store_id,
    )
  ) {
    return fail("Product not found.", 404);
  }
  if (product.publish_state !== "draft" && product.publish_state !== "rejected_publish") {
    return fail("Only draft or rejected products can be submitted for first publish.", 400);
  }

  const onlineOk = await hasAcceptedCommission(product.owner_store_id, "online");
  if (!onlineOk) {
    return fail(
      "Accept an online commission agreement before publishing products.",
      403,
    );
  }

  const pending = await countPendingForTarget("product", productId);
  if (pending > 0) {
    return fail("This product already has a pending request.", 409);
  }

  const payload = snapshotFromProduct(product);
  const requestId = await createCatalogChangeRequest({
    entity: "product",
    action: "create",
    kind: "product_publish",
    targetId: productId,
    payload,
    requestedBy: actor.id,
  });

  await setPublishState(productId, "pending_publish", { rejectionReason: null });
  await revalidateProduct(product.slug);

  await writeAudit({
    actorId: actor.id,
    actorRole: actor.role,
    actorUsername: actor.username,
    action: "product.publish.submit",
    entityType: "product",
    entityId: String(productId),
    newValues: { requestId, state: "pending_publish" },
    status: "success",
    meta,
  });

  return { ok: true, productId, requestId };
}

export async function submitProductEdit(
  productId: number,
  proposed: ProductSnapshot,
  actor: LifecycleActor,
  meta?: AuditMeta,
): Promise<OkId | Fail> {
  const isStaffSuggestion =
    actor.role === "staff" && can(actor.role, "products.submit_edit");

  if (!can(actor.role, "products.submit_edit") && !can(actor.role, "catalog.write")) {
    return fail("You cannot submit product edits.", 403);
  }

  const product = await getProductById(productId);
  if (!product) return fail("Product not found.", 404);
  if (
    !canReadProduct(
      { role: actor.role === "staff" ? "manager" : actor.role, storeId: actor.storeId },
      product.owner_store_id,
    ) &&
    actor.role !== "admin"
  ) {
    // Staff: same store only
    if (actor.role === "staff" && actor.storeId !== product.owner_store_id) {
      return fail("Product not found.", 404);
    }
    if (actor.role === "manager") return fail("Product not found.", 404);
  }
  if (actor.role === "staff" && actor.storeId !== product.owner_store_id) {
    return fail("Product not found.", 404);
  }

  if (isStaffSuggestion) {
    const pending = await countPendingForTarget("product", productId);
    if (pending > 0) {
      return fail("This product already has a pending request.", 409);
    }
    const requestId = await createCatalogChangeRequest({
      entity: "product",
      action: "update",
      kind: "staff_product_suggestion",
      targetId: productId,
      payload: proposed,
      requestedBy: actor.id,
    });
    await writeAudit({
      actorId: actor.id,
      actorRole: actor.role,
      actorUsername: actor.username,
      action: "product.suggest",
      entityType: "product",
      entityId: String(productId),
      newValues: { requestId },
      status: "success",
      meta,
    });
    return { ok: true, productId, requestId };
  }

  if (
    product.publish_state !== "live" &&
    product.publish_state !== "suspended"
  ) {
    return fail("Edits can only be submitted from Live or Suspended.", 400);
  }

  const pending = await countPendingForTarget("product", productId);
  if (pending > 0) {
    return fail("This product already has a pending request.", 409);
  }

  // Capture last approved before hiding (only when leaving live)
  const snapshot =
    product.publish_state === "live"
      ? snapshotFromProduct(product)
      : ((product.last_approved_snapshot as ProductSnapshot | null) ??
        snapshotFromProduct(product));

  const requestId = await createCatalogChangeRequest({
    entity: "product",
    action: "update",
    kind: "product_edit",
    targetId: productId,
    payload: proposed,
    requestedBy: actor.id,
  });

  await setPublishState(productId, "edit_pending", {
    snapshot,
    rejectionReason: null,
  });
  await revalidateProduct(product.slug);

  await writeAudit({
    actorId: actor.id,
    actorRole: actor.role,
    actorUsername: actor.username,
    action: "product.edit.submit",
    entityType: "product",
    entityId: String(productId),
    newValues: { requestId, state: "edit_pending" },
    status: "success",
    meta,
  });

  return { ok: true, productId, requestId };
}

export async function withdrawPendingEdit(
  productId: number,
  actor: LifecycleActor,
  meta?: AuditMeta,
): Promise<OkId | Fail> {
  if (!can(actor.role, "products.withdraw_edit")) {
    return fail("You cannot withdraw edit requests.", 403);
  }

  const product = await getProductById(productId);
  if (!product) return fail("Product not found.", 404);
  if (
    !canReadProduct(
      { role: actor.role, storeId: actor.storeId },
      product.owner_store_id,
    )
  ) {
    return fail("Product not found.", 404);
  }
  if (product.publish_state !== "edit_pending") {
    return fail("Only pending edits can be withdrawn.", 400);
  }

  const pending = await listCatalogChangeRequests({
    entity: "product",
    status: "pending",
  });
  const open = pending.find(
    (r) =>
      r.target_id === productId &&
      (r.kind === "product_edit" || r.kind === "product_publish"),
  );
  if (!open) return fail("No pending edit request found.", 404);
  if (open.requested_by !== actor.id && actor.role !== "admin") {
    return fail("You can only withdraw your own edit request.", 403);
  }

  const ok = await withdrawCatalogChangeRequest(open.id, actor.id);
  if (!ok) return fail("Could not withdraw the request.", 409);

  const snap = product.last_approved_snapshot as ProductSnapshot | null;
  if (snap) {
    await updateProduct(productId, {
      name: snap.name,
      description: snap.description ?? undefined,
      category_slug: snap.category_slug,
      image_url: snap.image_url,
      image_path: snap.image_path,
      is_featured: snap.is_featured,
      sort_order: snap.sort_order,
    });
    await upsertVariants(productId, snap.variants);
  }

  await setPublishState(productId, "live", { rejectionReason: null });
  await revalidateProduct(product.slug);

  await writeAudit({
    actorId: actor.id,
    actorRole: actor.role,
    actorUsername: actor.username,
    action: "product.edit.withdraw",
    entityType: "product",
    entityId: String(productId),
    newValues: { requestId: open.id, state: "live" },
    status: "success",
    meta,
  });

  return { ok: true, productId, requestId: open.id };
}

export async function adminReviewProductRequest(
  requestId: number,
  decision: {
    action: "approve" | "approve_with_edits" | "reject";
    approvedPayload?: ProductSnapshot;
    reason?: string;
  },
  actor: LifecycleActor,
  meta?: AuditMeta,
): Promise<OkId | Fail> {
  if (!can(actor.role, "products.approve") && !can(actor.role, "catalog.write")) {
    return fail("Only an admin can review product requests.", 403);
  }

  const request = await getCatalogChangeRequestById(requestId);
  if (!request || request.status !== "pending") {
    return fail("Request not found or no longer pending.", 404);
  }
  if (request.kind !== "product_publish" && request.kind !== "product_edit") {
    return fail("Not a product publish/edit request.", 400);
  }
  if (!request.target_id) return fail("Request is missing a product target.", 400);

  const product = await getProductById(request.target_id);
  if (!product) return fail("Product not found.", 404);

  if (decision.action === "reject") {
    const reason = (decision.reason ?? "").trim();
    if (!reason) return fail("A rejection reason is required.", 400);
    await markCatalogChangeRequest(requestId, "rejected", actor.id, reason);
    const nextState: PublishState =
      request.kind === "product_publish" ? "rejected_publish" : "suspended";
    await setPublishState(product.id, nextState, { rejectionReason: reason });
    await revalidateProduct(product.slug);
    await writeAudit({
      actorId: actor.id,
      actorRole: actor.role,
      actorUsername: actor.username,
      action:
        request.kind === "product_publish"
          ? "product.publish.reject"
          : "product.edit.reject",
      entityType: "product",
      entityId: String(product.id),
      newValues: { requestId, state: nextState, reason },
      status: "success",
      meta,
    });
    return { ok: true, productId: product.id, requestId };
  }

  let applied: ProductSnapshot;
  try {
    const raw =
      decision.action === "approve_with_edits" && decision.approvedPayload
        ? decision.approvedPayload
        : (JSON.parse(request.payload) as ProductSnapshot);
    applied = raw;
  } catch {
    return fail("Invalid request payload.", 400);
  }

  if (decision.action === "approve_with_edits") {
    await db
      .update(catalog_change_requests)
      .set({ approved_payload: JSON.stringify(applied) })
      .where(eq(catalog_change_requests.id, requestId));
  }

  await updateProduct(product.id, {
    name: applied.name,
    description: applied.description ?? undefined,
    category_slug: applied.category_slug,
    image_url: applied.image_url,
    image_path: applied.image_path,
    is_featured: applied.is_featured,
    sort_order: applied.sort_order,
    slug: applied.slug !== product.slug ? applied.slug : undefined,
  });
  await upsertVariants(product.id, applied.variants);

  const liveSnap: ProductSnapshot = {
    ...applied,
    slug: applied.slug || product.slug,
  };
  await setPublishState(product.id, "live", {
    snapshot: liveSnap,
    rejectionReason: null,
  });
  await markCatalogChangeRequest(requestId, "approved", actor.id, decision.reason ?? null);
  await revalidateProduct(liveSnap.slug);

  await writeAudit({
    actorId: actor.id,
    actorRole: actor.role,
    actorUsername: actor.username,
    action:
      request.kind === "product_publish"
        ? "product.publish.approve"
        : "product.edit.approve",
    entityType: "product",
    entityId: String(product.id),
    newValues: {
      requestId,
      state: "live",
      withEdits: decision.action === "approve_with_edits",
    },
    status: "success",
    meta,
  });

  return { ok: true, productId: product.id, requestId };
}

/** Manager accepts a staff suggestion → creates product_edit for admin. */
export async function promoteStaffSuggestion(
  suggestionId: number,
  actor: LifecycleActor,
  meta?: AuditMeta,
): Promise<OkId | Fail> {
  if (!can(actor.role, "stock.approve_staff") && actor.role !== "manager") {
    // managers approve staff suggestions
  }
  if (actor.role !== "manager" && actor.role !== "admin") {
    return fail("Only a manager can promote staff suggestions.", 403);
  }

  const suggestion = await getCatalogChangeRequestById(suggestionId);
  if (
    !suggestion ||
    suggestion.status !== "pending" ||
    suggestion.kind !== "staff_product_suggestion"
  ) {
    return fail("Suggestion not found.", 404);
  }
  if (!suggestion.target_id) return fail("Suggestion missing product.", 400);

  const product = await getProductById(suggestion.target_id);
  if (!product) return fail("Product not found.", 404);
  if (actor.role === "manager" && actor.storeId !== product.owner_store_id) {
    return fail("Not your store's product.", 403);
  }

  let proposed: ProductSnapshot;
  try {
    proposed = JSON.parse(suggestion.payload) as ProductSnapshot;
  } catch {
    return fail("Invalid suggestion payload.", 400);
  }

  await markCatalogChangeRequest(suggestionId, "approved", actor.id, "Promoted to admin edit");

  const result = await submitProductEdit(product.id, proposed, actor, meta);
  if (!result.ok) return result;

  if (result.requestId) {
    await db
      .update(catalog_change_requests)
      .set({ parent_request_id: suggestionId })
      .where(eq(catalog_change_requests.id, result.requestId));
  }

  return result;
}

export async function rejectStaffSuggestion(
  suggestionId: number,
  actor: LifecycleActor,
  reason: string,
  meta?: AuditMeta,
): Promise<{ ok: true } | Fail> {
  if (actor.role !== "manager" && actor.role !== "admin") {
    return fail("Only a manager can reject staff suggestions.", 403);
  }
  const suggestion = await getCatalogChangeRequestById(suggestionId);
  if (
    !suggestion ||
    suggestion.status !== "pending" ||
    suggestion.kind !== "staff_product_suggestion"
  ) {
    return fail("Suggestion not found.", 404);
  }
  if (!suggestion.target_id) return fail("Suggestion missing product.", 400);
  const product = await getProductById(suggestion.target_id);
  if (!product) return fail("Product not found.", 404);
  if (actor.role === "manager" && actor.storeId !== product.owner_store_id) {
    return fail("Not your store's product.", 403);
  }

  await markCatalogChangeRequest(
    suggestionId,
    "rejected",
    actor.id,
    reason.trim() || "Rejected",
  );
  await writeAudit({
    actorId: actor.id,
    actorRole: actor.role,
    actorUsername: actor.username,
    action: "product.suggest.reject",
    entityType: "product",
    entityId: String(product.id),
    newValues: { suggestionId },
    status: "success",
    meta,
  });
  return { ok: true };
}

/** Admin direct publish (bypass queue) — still audited. */
export async function adminSetLive(
  productId: number,
  actor: LifecycleActor,
  meta?: AuditMeta,
): Promise<OkId | Fail> {
  if (!can(actor.role, "catalog.write")) {
    return fail("Only an admin can publish directly.", 403);
  }
  const product = await getProductById(productId);
  if (!product) return fail("Product not found.", 404);
  const snap = snapshotFromProduct(product);
  await setPublishState(productId, "live", {
    snapshot: snap,
    rejectionReason: null,
  });
  await revalidateProduct(product.slug);
  await writeAudit({
    actorId: actor.id,
    actorRole: actor.role,
    actorUsername: actor.username,
    action: "product.admin.set_live",
    entityType: "product",
    entityId: String(productId),
    status: "success",
    meta,
  });
  return { ok: true, productId };
}

export async function findPendingProductRequest(productId: number) {
  const rows = await listCatalogChangeRequests({
    entity: "product",
    status: "pending",
  });
  return (
    rows.find(
      (r) =>
        r.target_id === productId &&
        (r.kind === "product_edit" ||
          r.kind === "product_publish" ||
          r.kind === "staff_product_suggestion"),
    ) ?? null
  );
}
