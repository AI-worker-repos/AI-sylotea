/**
 * Apply an approved catalog change request using the same query helpers
 * as the direct Super Admin write paths.
 */

import { revalidatePath } from "next/cache";
import {
  createCategory,
  updateCategory,
  deleteCategory,
  createProduct,
  updateProduct,
  deleteProduct,
  upsertVariants,
  getProductById,
  getCategoryById,
} from "@/modules/catalog/repository";
import { upsertStockRow } from "@/modules/stock/repository";
import { markCatalogChangeRequest } from "@/modules/admin/repository";
import type { CatalogChangeRequest } from "@/shared/db/schema";

function parsePayload(raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch {
    throw new Error("Invalid request payload.");
  }
}

async function revalidateProductPaths(slug?: string | null) {
  revalidatePath("/");
  revalidatePath("/shop");
  if (slug) revalidatePath(`/product/${slug}`);
}

async function revalidateCategoryPaths() {
  revalidatePath("/");
  revalidatePath("/shop");
  // Layout shares category nav
  revalidatePath("/", "layout");
}

export async function applyCatalogRequest(
  request: CatalogChangeRequest,
  reviewedBy: number,
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (request.status !== "pending") {
    return { ok: false, error: "This request is no longer pending." };
  }

  const payload = parsePayload(request.payload);

  try {
    if (request.entity === "category") {
      await applyCategory(request, payload);
    } else if (request.entity === "product") {
      await applyProduct(request, payload);
    } else if (request.entity === "stock") {
      await applyStock(payload);
    } else {
      return { ok: false, error: "Unknown entity type." };
    }

    const marked = await markCatalogChangeRequest(request.id, "approved", reviewedBy);
    if (!marked) {
      return { ok: false, error: "Could not mark the request as approved." };
    }
    return { ok: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Failed to apply change.";
    console.error("[applyCatalogRequest]", request.id, err);
    return { ok: false, error: msg };
  }
}

async function applyCategory(request: CatalogChangeRequest, payload: unknown) {
  const data = payload as {
    slug?: string;
    label?: string;
    emoji?: string;
    description?: string;
    image_url?: string;
    image_path?: string | null;
    sort_order?: number;
    is_active?: boolean;
  };

  if (request.action === "create") {
    if (!data.slug || !data.label) throw new Error("Missing category fields.");
    await createCategory({
      slug: data.slug,
      label: data.label,
      emoji: data.emoji ?? "",
      description: data.description,
      image_url: data.image_url ?? "",
      image_path: data.image_path ?? null,
      sort_order: data.sort_order ?? 0,
      is_active: data.is_active ?? true,
    });
    await revalidateCategoryPaths();
    return;
  }

  if (!request.target_id) throw new Error("Missing category id.");
  const existing = await getCategoryById(request.target_id);
  if (!existing) throw new Error("Category no longer exists.");

  if (request.action === "delete") {
    const ok = await deleteCategory(request.target_id);
    if (!ok) throw new Error("Could not delete category (it may still have products).");
    await revalidateCategoryPaths();
    return;
  }

  // update
  await updateCategory(request.target_id, {
    label: data.label,
    emoji: data.emoji,
    description: data.description,
    image_url: data.image_url,
    image_path: data.image_path,
    sort_order: data.sort_order,
    is_active: data.is_active,
  });
  await revalidateCategoryPaths();
}

async function applyProduct(request: CatalogChangeRequest, payload: unknown) {
  const data = payload as {
    slug?: string;
    name?: string;
    description?: string;
    category_slug?: string;
    image_url?: string;
    image_path?: string | null;
    is_active?: boolean;
    is_featured?: boolean;
    sort_order?: number;
    owner_store_id?: number;
    variants?: Array<{ label: string; price: number; sort_order: number }>;
  };

  if (request.action === "create") {
    if (!data.slug || !data.name || !data.category_slug || !data.image_url) {
      throw new Error("Missing product fields.");
    }
    if (!data.variants?.length) throw new Error("At least one variant is required.");
    const productId = await createProduct({
      slug: data.slug,
      name: data.name,
      description: data.description,
      category_slug: data.category_slug,
      image_url: data.image_url,
      image_path: data.image_path ?? null,
      is_active: data.is_active ?? true,
      is_featured: data.is_featured ?? false,
      sort_order: data.sort_order ?? 0,
      owner_store_id: data.owner_store_id && data.owner_store_id > 0 ? data.owner_store_id : 1,
    });
    await upsertVariants(productId, data.variants);
    await revalidateProductPaths(data.slug);
    return;
  }

  if (!request.target_id) throw new Error("Missing product id.");
  const existing = await getProductById(request.target_id);
  if (!existing) throw new Error("Product no longer exists.");

  if (request.action === "delete") {
    const ok = await deleteProduct(request.target_id);
    if (!ok) throw new Error("Could not delete product.");
    await revalidateProductPaths(existing.slug);
    return;
  }

  await updateProduct(request.target_id, {
    name: data.name,
    description: data.description,
    category_slug: data.category_slug,
    image_url: data.image_url,
    image_path: data.image_path,
    is_active: data.is_active,
    is_featured: data.is_featured,
    sort_order: data.sort_order,
  });
  if (data.variants?.length) {
    await upsertVariants(request.target_id, data.variants);
  }
  await revalidateProductPaths(existing.slug);
}

async function applyStock(payload: unknown) {
  const data = payload as {
    rows?: Array<{
      product_id: number;
      variant_label: string;
      stock_qty: number | null;
      is_available: boolean;
    }>;
  };
  if (!data.rows?.length) throw new Error("No stock rows in payload.");

  await Promise.all(
    data.rows.map((row) =>
      upsertStockRow(row.product_id, row.variant_label, row.stock_qty, row.is_available),
    ),
  );

  revalidatePath("/");
  revalidatePath("/shop");
  const productIds = [...new Set(data.rows.map((r) => r.product_id))];
  await Promise.all(
    productIds.map(async (id) => {
      const product = await getProductById(id).catch(() => null);
      if (product?.slug) revalidatePath(`/product/${product.slug}`);
    }),
  );
}
