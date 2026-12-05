/**
 * GET  /api/admin/products        — list all products (admin, including inactive)
 * POST /api/admin/products        — create product (Super Admin) or request (Staff)
 */

import { NextRequest, NextResponse } from "next/server";
import { z, ZodError } from "zod";
import {
  getAllProductsAdmin,
  createProduct,
  upsertVariants,
  getAllCategoriesAdmin,
} from "@/shared/db/queries";
import { revalidatePath } from "next/cache";
import {
  requireAdmin,
  canWriteCatalogDirectly,
  isSuperAdmin,
  isManager,
  isStaff,
} from "@/modules/admin/auth";
import { canReadProduct } from "@/modules/admin/scope";
import { writeAudit, auditMetaFrom } from "@/modules/admin/audit";
import { getStoreById } from "@/modules/admin/repository";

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

const createProductSchema = z.object({
  slug: z
    .string()
    .min(2)
    .max(200)
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug must be lowercase letters, numbers, and hyphens only",
    ),
  name: z.string().min(1).max(200),
  description: z.string().max(5000).optional().default(""),
  category_slug: z.string().min(1).max(100),
  image_url: z.string().min(1).max(500),
  image_path: z.string().max(500).nullable().optional(),
  is_active: z.boolean().default(true),
  is_featured: z.boolean().default(false),
  sort_order: z.number().int().min(0).default(0),
  owner_store_id: z.number().int().positive(),
  variants: z.array(variantSchema).min(1, "At least one variant is required"),
});

export async function GET() {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;
  if (isStaff(auth.admin) || auth.admin.kind !== "user") {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
  try {
    const rows = await getAllProductsAdmin();
    const visible = rows.filter((p) =>
      canReadProduct(
        { role: auth.admin.role, storeId: auth.admin.storeId },
        p.owner_store_id,
      ),
    );
    const products = isSuperAdmin(auth.admin) || isManager(auth.admin)
      ? visible.map((p) => {
          if (isSuperAdmin(auth.admin)) return p;
          const { owner_store_id: _owner, ...rest } = p;
          return rest;
        })
      : [];
    return NextResponse.json({ products });
  } catch (err) {
    console.error("[admin/products GET]", err);
    return NextResponse.json({ error: "Failed to fetch products." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  const auth = await requireAdmin();
  if (auth.error) return auth.error;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  let parsed: z.infer<typeof createProductSchema>;
  try {
    parsed = createProductSchema.parse(body);
  } catch (err) {
    if (err instanceof ZodError) {
      return NextResponse.json(
        { error: err.issues[0]?.message ?? "Validation error." },
        { status: 400 },
      );
    }
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  const validSlugs = await getCategorySlugs();
  if (!validSlugs.includes(parsed.category_slug)) {
    return NextResponse.json({ error: "Invalid category slug." }, { status: 400 });
  }

  const store = await getStoreById(parsed.owner_store_id);
  if (!store) {
    return NextResponse.json({ error: "Store not found." }, { status: 400 });
  }

  // Managers create drafts; admins can create live (or draft via is_active=false).
  if (isManager(auth.admin) && auth.admin.kind === "user") {
    const { createDraftProduct } = await import("@/modules/catalog/product-lifecycle");
    const result = await createDraftProduct(
      {
        slug: parsed.slug,
        name: parsed.name,
        description: parsed.description,
        category_slug: parsed.category_slug,
        image_url: parsed.image_url,
        image_path: parsed.image_path ?? null,
        is_featured: parsed.is_featured,
        sort_order: parsed.sort_order,
        owner_store_id: auth.admin.storeId ?? store.id,
        variants: parsed.variants,
      },
      {
        id: auth.admin.id,
        role: auth.admin.role,
        username: auth.admin.username,
        storeId: auth.admin.storeId,
      },
      auditMetaFrom(request.headers),
    );
    if (!result.ok) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }
    return NextResponse.json({ ok: true, productId: result.productId, draft: true }, { status: 201 });
  }

  if (!canWriteCatalogDirectly(auth.admin)) {
    return NextResponse.json({ error: "Only an admin can change the catalog." }, { status: 403 });
  }

  try {
    const publish_state = parsed.is_active ? "live" : "draft";
    const productId = await createProduct({
      slug: parsed.slug,
      name: parsed.name,
      description: parsed.description,
      category_slug: parsed.category_slug,
      image_url: parsed.image_url,
      image_path: parsed.image_path ?? null,
      is_active: parsed.is_active,
      is_featured: parsed.is_featured,
      sort_order: parsed.sort_order,
      owner_store_id: store.id,
      publish_state,
    });

    await upsertVariants(productId, parsed.variants);
    if (auth.admin.kind === "user") {
      await writeAudit({
        actorId: auth.admin.id,
        actorRole: auth.admin.role,
        actorUsername: auth.admin.username,
        action: "product.owner.assign",
        entityType: "product",
        entityId: String(productId),
        oldValues: null,
        newValues: { ownerStoreId: store.id, storeName: store.name, publish_state },
        status: "success",
        meta: auditMetaFrom(request.headers),
      });
    }

    revalidatePath("/");
    revalidatePath("/shop");
    revalidatePath(`/product/${parsed.slug}`);

    return NextResponse.json({ ok: true, productId }, { status: 201 });
  } catch (err: unknown) {
    console.error("[admin/products POST]", err);
    const msg = (err as { message?: string }).message ?? "";
    if (msg.includes("Duplicate entry") && msg.includes("slug")) {
      return NextResponse.json(
        { error: "A product with this slug already exists." },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: "Failed to create product." }, { status: 500 });
  }
}
