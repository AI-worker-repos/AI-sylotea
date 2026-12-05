/**
 * Catalog repository — categories, products, variants, pricing lookups.
 * Only this module (and sibling repositories) should touch catalog tables.
 */
import { db } from "@/shared/db/client";
import {
  categories,
  products,
  product_variants,
} from "@/shared/db/schema";
import type {
  Category,
  Product,
  ProductVariant,
} from "@/shared/db/schema";
import {
  eq,
  and,
  sql,
  inArray,
  notInArray,
  asc,
} from "drizzle-orm";

/* ════════════════════════════════════════════════════════════════════
   Category helpers
   ════════════════════════════════════════════════════════════════════ */

export type CategoryRow = Category;

/**
 * Storefront categories: active AND at least one active product.
 * Empty categories stay in admin but are hidden from nav, footer, home, shop, etc.
 */
export async function getActiveCategories(): Promise<CategoryRow[]> {
  // Plain select + Set (not selectDistinct) — more reliable across MySQL/MariaDB.
  const activeProducts = await db
    .select({ category_slug: products.category_slug })
    .from(products)
    .where(eq(products.publish_state, "live"));

  const slugs = [...new Set(activeProducts.map((p) => p.category_slug))];
  if (slugs.length === 0) return [];

  return db
    .select()
    .from(categories)
    .where(and(eq(categories.is_active, true), inArray(categories.slug, slugs)))
    .orderBy(asc(categories.sort_order));
}

/** All categories (admin — including inactive). */
export async function getAllCategoriesAdmin(): Promise<CategoryRow[]> {
  return db.select().from(categories).orderBy(asc(categories.sort_order));
}

/** Single category by slug (active or admin). */
export async function getCategoryBySlug(slug: string): Promise<CategoryRow | null> {
  const [row] = await db
    .select()
    .from(categories)
    .where(eq(categories.slug, slug))
    .limit(1);
  return row ?? null;
}

export async function getCategoryById(id: number): Promise<CategoryRow | null> {
  const [row] = await db
    .select()
    .from(categories)
    .where(eq(categories.id, id))
    .limit(1);
  return row ?? null;
}

export interface CreateCategoryInput {
  slug: string;
  label: string;
  emoji: string;
  description?: string;
  image_url: string;
  image_path?: string | null;
  sort_order?: number;
  is_active?: boolean;
}

export async function createCategory(input: CreateCategoryInput): Promise<number> {
  const [result] = await db.insert(categories).values({
    slug: input.slug,
    label: input.label,
    emoji: input.emoji,
    description: input.description ?? null,
    image_url: input.image_url,
    image_path: input.image_path ?? null,
    sort_order: input.sort_order ?? 0,
    is_active: input.is_active ?? true,
  });
  return (result as { insertId: number }).insertId;
}

export interface UpdateCategoryInput extends Partial<Omit<CreateCategoryInput, "slug">> {
  updated_at?: Date;
}

export async function updateCategory(id: number, input: UpdateCategoryInput): Promise<boolean> {
  const set: Record<string, unknown> = { ...input, updated_at: new Date() };
  const [result] = await db.update(categories).set(set).where(eq(categories.id, id));
  return (result as { affectedRows: number }).affectedRows > 0;
}

/** Safe delete — will fail if products reference this category (FK RESTRICT). */
export async function deleteCategory(id: number): Promise<boolean> {
  const [result] = await db.delete(categories).where(eq(categories.id, id));
  return (result as { affectedRows: number }).affectedRows > 0;
}

/* ════════════════════════════════════════════════════════════════════
   Product helpers
   ════════════════════════════════════════════════════════════════════ */

export type ProductWithVariants = Product & { variants: ProductVariant[] };

/** Columns safe to send to the storefront. owner_store_id is intentionally absent. */
export const PUBLIC_PRODUCT_COLUMNS = {
  id: products.id,
  slug: products.slug,
  name: products.name,
  description: products.description,
  category_slug: products.category_slug,
  image_url: products.image_url,
  image_path: products.image_path,
  is_active: products.is_active,
  is_featured: products.is_featured,
  sort_order: products.sort_order,
  publish_state: products.publish_state,
  created_at: products.created_at,
  updated_at: products.updated_at,
} as const;

export type PublicProduct = {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  category_slug: string;
  image_url: string;
  image_path: string | null;
  is_active: boolean;
  is_featured: boolean;
  sort_order: number;
  publish_state: import("@/shared/db/schema").PublishState;
  created_at: Date;
  updated_at: Date;
};

export type PublicProductWithVariants = PublicProduct & { variants: ProductVariant[] };

/** Attach variants to an array of product rows. */
async function attachVariants<T extends { id: number }>(
  rows: T[],
): Promise<Array<T & { variants: ProductVariant[] }>> {
  if (rows.length === 0) return [];
  const ids = rows.map((r) => r.id);
  const vars = await db
    .select()
    .from(product_variants)
    .where(inArray(product_variants.product_id, ids))
    .orderBy(asc(product_variants.sort_order));

  const varMap = new Map<number, ProductVariant[]>();
  for (const v of vars) {
    const list = varMap.get(v.product_id) ?? [];
    list.push(v);
    varMap.set(v.product_id, list);
  }

  return rows.map((r) => ({ ...r, variants: varMap.get(r.id) ?? [] }));
}

/** All live (sellable) products ordered by sort_order. */
export async function getAllProducts(): Promise<PublicProductWithVariants[]> {
  const rows = await db
    .select(PUBLIC_PRODUCT_COLUMNS)
    .from(products)
    .where(eq(products.publish_state, "live"))
    .orderBy(asc(products.sort_order));
  return attachVariants(rows);
}

/** All products regardless of is_active (for admin). */
export async function getAllProductsAdmin(): Promise<ProductWithVariants[]> {
  const rows = await db
    .select()
    .from(products)
    .orderBy(asc(products.sort_order));
  return attachVariants(rows);
}

/** Single product by slug (live only — for storefront). */
export async function getProductBySlug(slug: string): Promise<PublicProductWithVariants | null> {
  const [row] = await db
    .select(PUBLIC_PRODUCT_COLUMNS)
    .from(products)
    .where(and(eq(products.slug, slug), eq(products.publish_state, "live")))
    .limit(1);
  if (!row) return null;
  const [withVars] = await attachVariants([row]);
  return withVars ?? null;
}

/** Single product by slug (admin — includes inactive). */
export async function getProductBySlugAdmin(slug: string): Promise<ProductWithVariants | null> {
  const [row] = await db
    .select()
    .from(products)
    .where(eq(products.slug, slug))
    .limit(1);
  if (!row) return null;
  const [withVars] = await attachVariants([row]);
  return withVars ?? null;
}

/** Single product by id (admin). */
export async function getProductById(id: number): Promise<ProductWithVariants | null> {
  const [row] = await db
    .select()
    .from(products)
    .where(eq(products.id, id))
    .limit(1);
  if (!row) return null;
  const [withVars] = await attachVariants([row]);
  return withVars ?? null;
}

/** Products by category slug (live only). */
export async function getProductsByCategory(categorySlug: string): Promise<PublicProductWithVariants[]> {
  const rows = await db
    .select(PUBLIC_PRODUCT_COLUMNS)
    .from(products)
    .where(and(eq(products.category_slug, categorySlug), eq(products.publish_state, "live")))
    .orderBy(asc(products.sort_order));
  return attachVariants(rows);
}

/** All live product slugs (for generateStaticParams). */
export async function getAllProductSlugs(): Promise<string[]> {
  const rows = await db
    .select({ slug: products.slug })
    .from(products)
    .where(eq(products.publish_state, "live"));
  return rows.map((r) => r.slug);
}

/** Featured products (is_featured=true, live) ordered by sort_order. */
export async function getFeaturedProducts(): Promise<PublicProductWithVariants[]> {
  const rows = await db
    .select(PUBLIC_PRODUCT_COLUMNS)
    .from(products)
    .where(and(eq(products.publish_state, "live"), eq(products.is_featured, true)))
    .orderBy(asc(products.sort_order));
  return attachVariants(rows);
}

/* ─── Create / Update / Delete ───────────────────────────────────── */

export interface CreateProductInput {
  slug: string;
  name: string;
  description?: string;
  category_slug: string;
  image_url: string;
  image_path?: string | null;
  is_active?: boolean;
  is_featured?: boolean;
  sort_order?: number;
  owner_store_id: number;
  publish_state?: import("@/shared/db/schema").PublishState;
  last_approved_snapshot?: Record<string, unknown> | null;
  rejection_reason?: string | null;
}

export async function createProduct(input: CreateProductInput): Promise<number> {
  const publishState = input.publish_state ?? (input.is_active === false ? "draft" : "live");
  const isActive = publishState === "live";
  const [result] = await db.insert(products).values({
    slug: input.slug,
    name: input.name,
    description: input.description ?? null,
    category_slug: input.category_slug,
    image_url: input.image_url,
    image_path: input.image_path ?? null,
    is_active: isActive,
    is_featured: input.is_featured ?? false,
    sort_order: input.sort_order ?? 0,
    owner_store_id: input.owner_store_id,
    publish_state: publishState,
    last_approved_snapshot: input.last_approved_snapshot ?? null,
    rejection_reason: input.rejection_reason ?? null,
  });
  return (result as { insertId: number }).insertId;
}

export interface UpdateProductInput extends Partial<CreateProductInput> {
  updated_at?: Date;
}

export async function updateProduct(id: number, input: UpdateProductInput): Promise<boolean> {
  const set: Record<string, unknown> = { ...input, updated_at: new Date() };
  const [result] = await db.update(products).set(set).where(eq(products.id, id));
  return (result as { affectedRows: number }).affectedRows > 0;
}

export async function deleteProduct(id: number): Promise<boolean> {
  const [result] = await db.delete(products).where(eq(products.id, id));
  return (result as { affectedRows: number }).affectedRows > 0;
}

/**
 * Replace variants for a product while PRESERVING stock columns on existing rows.
 * - Labels that exist → UPDATE price + sort_order only (is_available/stock_qty kept)
 * - New labels → INSERT with defaults (is_available=true, stock_qty=null)
 * - Removed labels → DELETE
 */
export async function upsertVariants(
  productId: number,
  variants: Array<{ label: string; price: number; sort_order: number }>,
): Promise<void> {
  if (variants.length === 0) {
    await db.delete(product_variants).where(eq(product_variants.product_id, productId));
    return;
  }

  const newLabels = variants.map((v) => v.label);

  // Delete removed labels
  await db
    .delete(product_variants)
    .where(
      and(
        eq(product_variants.product_id, productId),
        notInArray(product_variants.label, newLabels),
      ),
    );

  // Insert new + update existing (ON DUPLICATE KEY UPDATE preserves stock columns)
  await db
    .insert(product_variants)
    .values(
      variants.map((v) => ({
        product_id: productId,
        label: v.label,
        price: v.price,
        sort_order: v.sort_order,
        // is_available and stock_qty intentionally omitted → defaults apply for new rows
        // ON DUPLICATE KEY UPDATE will NOT overwrite them for existing rows
      })),
    )
    .onDuplicateKeyUpdate({
      set: {
        price: sql`VALUES(price)`,
        sort_order: sql`VALUES(sort_order)`,
        // Intentionally NOT updating is_available or stock_qty
      },
    });
}

/** Lightweight product lookup for order repricing: returns variants keyed by slug. */
export async function getProductPricingBySlug(
  slug: string,
): Promise<Array<{ label: string; price: number }> | null> {
  const p = await getProductBySlug(slug);
  if (!p) return null;
  return p.variants.map((v) => ({ label: v.label, price: v.price }));
}

/** Batch lightweight repricing lookup by slug list (includes stock info for order check).
 *  Returns a map of slug → { productId (DB id), variants }.
 *  The productId here is the authoritative DB auto-increment id — callers must use
 *  this for order_lines.product_id and stock deduction, NOT the client-supplied id.
 */
export type DbVariantEntry = {
  productId: number;
  /** Internal only — never send to customer clients. */
  ownerStoreId: number;
  variants: Array<{ label: string; price: number; is_available: boolean; stock_qty: number | null }>;
};

export async function getVariantPricingBySlugs(
  slugs: string[],
): Promise<Map<string, DbVariantEntry>> {
  if (slugs.length === 0) return new Map();
  const rows = await db
    .select()
    .from(products)
    .where(and(eq(products.publish_state, "live"), inArray(products.slug, slugs)));
  const productIds = rows.map((r) => r.id);
  const vars =
    productIds.length === 0
      ? []
      : await db
          .select()
          .from(product_variants)
          .where(inArray(product_variants.product_id, productIds))
          .orderBy(asc(product_variants.sort_order));

  const idToSlug = new Map(rows.map((r) => [r.id, r.slug]));
  const result = new Map<string, DbVariantEntry>();
  for (const r of rows) {
    result.set(r.slug, {
      productId: r.id,
      ownerStoreId: r.owner_store_id,
      variants: [],
    });
  }
  for (const v of vars) {
    const slug = idToSlug.get(v.product_id);
    if (slug) {
      const entry = result.get(slug);
      if (entry) {
        entry.variants.push({
          label: v.label,
          price: v.price,
          is_available: v.is_available,
          stock_qty: v.stock_qty ?? null,
        });
      }
    }
  }
  return result;
}
