/**
 * One-time seed: inserts all products + variants from products.ts into MySQL.
 *
 * Run once AFTER applying 0001_products_phpmyadmin.sql in phpMyAdmin:
 *   npx tsx src/lib/db/seed.ts
 *
 * Safe to re-run — uses onDuplicateKeyUpdate so it won't crash on duplicates.
 */

import { config as loadEnv } from "dotenv";
loadEnv({ path: ".env.local" });
loadEnv({ path: ".env" });
// Import the static data file relative to THIS file's location (src/lib/db/)
import staticProducts from "@/modules/catalog/seed/products";
import { db } from "@/shared/db/client";
import { products as productsTable, product_variants } from "@/shared/db/schema";
import { eq, sql } from "drizzle-orm";

// IDs that should be featured on the home page carousel
const FEATURED_IDS = new Set([13, 14, 15, 16, 17, 18]);

async function main() {
  console.log(`Seeding ${staticProducts.length} products…`);

  for (const p of staticProducts) {
    // Insert or update the product row (keyed on slug unique constraint)
    await db
      .insert(productsTable)
      .values({
        slug: p.slug,
        name: p.name,
        description: p.description,
        category_slug: p.category,
        // Legacy images are relative paths (/img/…); stored in image_url as-is.
        // image_path stays null — these were not uploaded via img.sylotea.com.
        image_url: p.image,
        image_path: null,
        is_active: true,
        is_featured: FEATURED_IDS.has(p.id),
        sort_order: p.id,
        owner_store_id: 1,
      })
      .onDuplicateKeyUpdate({
        set: {
          // Keep existing data on re-run; only refresh non-critical fields
          name: p.name,
          description: p.description,
          sort_order: p.id,
          updated_at: sql`CURRENT_TIMESTAMP`,
        },
      });

    // Fetch the DB row (by slug) to get the auto-increment id
    const [row] = await db
      .select({ id: productsTable.id })
      .from(productsTable)
      .where(eq(productsTable.slug, p.slug))
      .limit(1);

    if (!row) {
      console.warn(`  ⚠ Could not retrieve DB id for slug "${p.slug}", skipping variants`);
      continue;
    }

    const dbProductId = row.id;

    // Insert or update variants (keyed on the unique(product_id, label) constraint)
    for (let i = 0; i < p.variants.length; i++) {
      const v = p.variants[i];
      await db
        .insert(product_variants)
        .values({
          product_id: dbProductId,
          label: v.label,
          price: v.price,
          sort_order: i,
        })
        .onDuplicateKeyUpdate({
          set: {
            price: v.price,
            sort_order: i,
          },
        });
    }

    console.log(`  ✓ ${p.slug} (db_id=${dbProductId}, variants=${p.variants.length})`);
  }

  console.log("\nSeed complete.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
