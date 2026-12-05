/**
 * GET    /api/admin/products/[id]
 * PATCH  /api/admin/products/[id]  — update or queue Staff request
 * DELETE /api/admin/products/[id]  — delete or queue Staff request
 */

import { NextRequest, NextResponse } from "next/server";
import { z, ZodError } from "zod";
import {
  getProductById,
  updateProduct,
  deleteProduct,
  upsertVariants,
  getAllCategoriesAdmin,
} from "@/shared/db/queries";
import { revalidatePath } from "next/cache";
import {
  requireAdmin,
  canWriteCatalogDirectly,
  isSuperAdmin,
} from "@/modules/admin/auth";
import { canReadProduct } from "@/modules/admin/scope";
import { auditMetaFrom } from "@/modules/admin/audit";
import { assignProductOwner } from "@/modules/catalog/assign-owner";

async function getCategorySlugs(): Promise<[string, ...string[]]> {
  try {
    const cats = await getAllCategoriesAdmin();
    if (cats.length > 0) return cats.map((c) => c.slug) as [string, ...string[]];
  } catch {
    /* fall through */
  }
  return [
    "tea",
    "spices",
    "nuts-and-others",
    "oil",
    "honey",
    "sugar-and-jaggery",
    "ghee",
    "dates",
    "rice",
  ];
}

const variantSchema = z.object({
  label: z.string().min(1).max(50),
  price: z.number().int().positive(),
  sort_order: z.number().int().min(0).default(0),
});

const patchProductSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().max(5000).optional(),
  category_slug: z.string().min(1).max(100).optional(),
  image_url: z.string().min(1).max(500).optional(),
  image_path: z.string().max(500).nullable().optional(),
  is_active: z.boolean().optional(),
  is_featured: z.boolean().optional(),
  sort_order: z.number().int().min(0).optional(),
  owner_store_id: z.number().int().positive().optional(),
  variants: z.array(variantSchema).min(1).optional(),
});

interface RouteContext {
  params: Promise<{ id: string }>;
}

function parseId(idStr: string): number | null {
  const n = parseInt(idStr, 10);
  return isNaN(n) ? null : n;
}

export async function GET(_req: NextRequest, { params }: RouteContext) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const { id: idStr } = await params;
  const id = parseId(idStr);
  if (!id) return NextResponse.json({ error: "Invalid id." }, { status: 400 });

  const product = await getProductById(id).catch(() => null);
  if (!product) return NextResponse.json({ error: "Product not found." }, { status: 404 });
  if (
    auth.admin.kind !== "user" ||
    !canReadProduct(
      { role: auth.admin.role, storeId: auth.admin.storeId },
      product.owner_store_id,
    )
  ) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }
  if (!isSuperAdmin(auth.admin)) {
    const { owner_store_id: _owner, ...rest } = product;
    return NextResponse.json({ product: rest });
  }

  return NextResponse.json({ product });
}

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const { id: idStr } = await params;
  const id = parseId(idStr);
  if (!id) return NextResponse.json({ error: "Invalid id." }, { status: 400 });

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  let parsed: z.infer<typeof patchProductSchema>;
  try {
    parsed = patchProductSchema.parse(body);
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message ?? "Validation error." },
        { status: 400 },
      );
    }
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (parsed.category_slug) {
    const validSlugs = await getCategorySlugs();
    if (!validSlugs.includes(parsed.category_slug)) {
      return NextResponse.json({ error: "Invalid category slug." }, { status: 400 });
    }
  }

  const existing = await getProductById(id).catch(() => null);
  if (!existing) return NextResponse.json({ error: "Product not found." }, { status: 404 });
  if (
    auth.admin.kind !== "user" ||
    !canReadProduct(
      { role: auth.admin.role, storeId: auth.admin.storeId },
      existing.owner_store_id,
    )
  ) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  if (!canWriteCatalogDirectly(auth.admin)) {
    return NextResponse.json({ error: "Only an admin can change the catalog." }, { status: 403 });
  }

  try {
    const { variants, owner_store_id, ...fields } = parsed;
    if (owner_store_id != null && auth.admin.kind === "user") {
      const assigned = await assignProductOwner(
        {
          productId: id,
          storeId: owner_store_id,
          previousStoreId: existing.owner_store_id,
        },
        auth.admin,
        auditMetaFrom(request.headers),
      );
      if (!assigned.ok) {
        return NextResponse.json({ error: assigned.error }, { status: assigned.status });
      }
    }
    const updated = await updateProduct(id, fields);
    if (!updated) return NextResponse.json({ error: "Product not found." }, { status: 404 });

    if (variants) {
      await upsertVariants(id, variants);
    }

    revalidatePath("/");
    revalidatePath("/shop");
    revalidatePath(`/product/${existing.slug}`);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[admin/products PATCH]", err);
    return NextResponse.json({ error: "Failed to update product." }, { status: 500 });
  }
}

export async function DELETE(_req: NextRequest, { params }: RouteContext) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  const { id: idStr } = await params;
  const id = parseId(idStr);
  if (!id) return NextResponse.json({ error: "Invalid id." }, { status: 400 });

  const existing = await getProductById(id).catch(() => null);
  if (!existing) return NextResponse.json({ error: "Product not found." }, { status: 404 });
  if (
    auth.admin.kind !== "user" ||
    !canReadProduct(
      { role: auth.admin.role, storeId: auth.admin.storeId },
      existing.owner_store_id,
    )
  ) {
    return NextResponse.json({ error: "Product not found." }, { status: 404 });
  }

  if (!canWriteCatalogDirectly(auth.admin)) {
    return NextResponse.json({ error: "Only an admin can change the catalog." }, { status: 403 });
  }

  try {
    const deleted = await deleteProduct(id);
    if (!deleted) return NextResponse.json({ error: "Product not found." }, { status: 404 });
    revalidatePath("/");
    revalidatePath("/shop");
    revalidatePath(`/product/${existing.slug}`);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[admin/products DELETE]", err);
    return NextResponse.json({ error: "Failed to delete product." }, { status: 500 });
  }
}
