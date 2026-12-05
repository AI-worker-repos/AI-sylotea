/**
 * One-time script: uploads all product images from public/img/ to
 * img.sylotea.com and writes an SQL file you can run in phpMyAdmin to
 * update the image_url + image_path columns in the products table.
 *
 * Prerequisites:
 *   1. IMG_API_KEY must be set in .env.local
 *   2. Run AFTER 0001_products_phpmyadmin.sql and 0002_seed_products_phpmyadmin.sql
 *      have already been applied (products rows must exist)
 *
 * Usage:
 *   npx tsx src/scripts/upload-product-images.ts
 *
 * Output:
 *   src/lib/db/migrations/0003_update_image_urls_phpmyadmin.sql
 *   (paste into phpMyAdmin → SQL tab → Go)
 */

import { config as loadEnv } from "dotenv";
// dotenv/config only loads .env — explicitly load .env.local (Next.js convention)
loadEnv({ path: ".env.local" });
loadEnv({ path: ".env" }); // fallback

import fs from "fs";
import path from "path";

// ── Config ───────────────────────────────────────────────────────────────────

const IMG_BASE_URL = "https://img.sylotea.com";
const API_KEY = process.env.IMG_API_KEY;
const PUBLIC_DIR = path.resolve(process.cwd(), "public");
const OUTPUT_SQL = path.resolve(
  process.cwd(),
  "src/lib/db/migrations/0003_update_image_urls_phpmyadmin.sql",
);

// Product list — slug + local image path (from src/data/products.ts)
const PRODUCTS: Array<{ slug: string; localImage: string }> = [
  // ── Tea
  { slug: "black-tea",               localImage: "/img/tea/bold-black-tea.jpg" },
  { slug: "green-tea",               localImage: "/img/tea/green-tea.jpg" },
  { slug: "masala-tea",              localImage: "/img/tea/special-sylotea-tea.jpg" },
  // ── Spices
  { slug: "cloves",                  localImage: "/img/spices/cloves.jpg" },
  { slug: "cardamom",                localImage: "/img/spices/cardamom.jpg" },
  { slug: "nutmeg",                  localImage: "/img/spices/nutmeg.jpg" },
  { slug: "star-masala",             localImage: "/img/spices/star-masala.jpg" },
  { slug: "mix-masala",              localImage: "/img/spices/mix-masala.jpg" },
  { slug: "cinnamon",                localImage: "/img/spices/cinnamon.jpg" },
  // ── Nuts & Others
  { slug: "almond",                  localImage: "/img/nuts-and-others/almond.jpg" },
  { slug: "chia-seeds",              localImage: "/img/nuts-and-others/chia-seeds.jpg" },
  { slug: "cashew-nut",              localImage: "/img/nuts-and-others/cashew-nut.jpg" },
  { slug: "roasted-cashew-nuts",     localImage: "/img/nuts-and-others/roasted-cashew-nuts.jpg" },
  { slug: "roasted-chinese-almonds", localImage: "/img/nuts-and-others/roasted-chinese-almonds.jpg" },
  { slug: "raw-chinese-almonds",     localImage: "/img/nuts-and-others/raw-chinese-almonds.jpg" },
  { slug: "pistachio-nuts",          localImage: "/img/nuts-and-others/pistachio-nuts.jpg" },
  // ── Oil
  { slug: "black-cumin-oil",         localImage: "/img/oil/black-cumin-oil.jpg" },
  { slug: "coconut-oil",             localImage: "/img/oil/coconut-oil.jpg" },
  { slug: "olive-oil",               localImage: "/img/oil/olive-oil.jpg" },
  { slug: "linseed-oil",             localImage: "/img/oil/linseed-oil.jpg" },
  { slug: "ghani-broken-mustard-oil",localImage: "/img/oil/ghani-broken-mustard-oil.jpg" },
  { slug: "sesame-oil",              localImage: "/img/oil/sesame-oil.jpg" },
  // ── Honey
  { slug: "natural-chak-honey",      localImage: "/img/honey/natural-chak-honey.jpg" },
  { slug: "mustard-flower-honey",    localImage: "/img/honey/mustard-flower-honey.jpg" },
  { slug: "lychee-flower-honey",     localImage: "/img/honey/lychee-flower-honey.jpg" },
  { slug: "black-cumin-flower-honey",localImage: "/img/honey/black-cumin-flower-honey.jpg" },
  // ── Sugar & Jaggery
  { slug: "red-sugar",               localImage: "/img/sugar-and-jaggery/eed-sugar.jpg" },
  { slug: "date-molasses",           localImage: "/img/sugar-and-jaggery/date-molasses.jpg" },
  // ── Ghee
  { slug: "gawa-ghee",               localImage: "/img/ghee/gawa-ghee.jpg" },
  { slug: "cream-ghee",              localImage: "/img/ghee/cream-ghee.jpg" },
  { slug: "butter",                  localImage: "/img/ghee/butter.jpg" },
  // ── Dates
  { slug: "ajwa-date",               localImage: "/img/dates/ajwa-date.jpg" },
  { slug: "maryam-date",             localImage: "/img/dates/maryam.jpg" },
  { slug: "mabrum-date",             localImage: "/img/dates/mabrum.jpg" },
  { slug: "kurma-date",              localImage: "/img/dates/kurma.jpg" },
  { slug: "date-palm",               localImage: "/img/dates/date-palm.jpg" },
  { slug: "medjool-dates",           localImage: "/img/dates/premium-date.jpg" },
  // ── Rice
  { slug: "basmati-rice",            localImage: "/img/rice/basmati-rice-long-grain.jpg" },
  { slug: "chinigura-rice",          localImage: "/img/rice/chinigura-rice.jpg" },
  { slug: "katari-atop-rice",        localImage: "/img/rice/katari-atop-rice.jpg" },
];

// ── Helpers ──────────────────────────────────────────────────────────────────

function escapeSql(str: string): string {
  return str.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

function getMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  const map: Record<string, string> = {
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".png": "image/png",
    ".webp": "image/webp",
    ".gif": "image/gif",
    ".avif": "image/avif",
  };
  return map[ext] ?? "image/jpeg";
}

interface UploadResult {
  slug: string;
  url: string;
  imagePath: string;
}

async function uploadImage(
  slug: string,
  localImage: string,
): Promise<UploadResult | null> {
  const absolutePath = path.join(PUBLIC_DIR, localImage);

  if (!fs.existsSync(absolutePath)) {
    console.warn(`  ⚠  [${slug}] File not found: ${absolutePath} — skipping`);
    return null;
  }

  const fileBuffer = fs.readFileSync(absolutePath);
  const fileName = path.basename(localImage);
  const mimeType = getMimeType(localImage);

  // Use File (not Blob) so the multipart Content-Disposition header includes
  // a filename — PHP's move_uploaded_file requires this to populate $_FILES.
  // File is available globally in Node 20+; tsx polyfills it via V8 for 18+.
  const file = new File([fileBuffer], fileName, { type: mimeType });
  const formData = new FormData();
  // upload.php expects the field named "image" (upload-file.php uses "file")
  formData.append("image", file);

  let res: Response;
  try {
    res = await fetch(`${IMG_BASE_URL}/upload.php`, {
      method: "POST",
      headers: { "X-API-Key": API_KEY! },
      body: formData,
    });
  } catch (err) {
    console.error(`  ✗  [${slug}] Network error:`, err);
    return null;
  }

  if (res.status !== 201) {
    let detail = "";
    try {
      const j = (await res.json()) as { error?: string };
      detail = j.error ?? "";
    } catch { /* ignore */ }
    console.error(`  ✗  [${slug}] Upload failed (HTTP ${res.status}): ${detail}`);
    return null;
  }

  let data: { url?: string; path?: string };
  try {
    data = (await res.json()) as { url?: string; path?: string };
  } catch {
    console.error(`  ✗  [${slug}] Invalid JSON response`);
    return null;
  }

  if (!data.url || !data.path) {
    console.error(`  ✗  [${slug}] Missing url/path in response`);
    return null;
  }

  return { slug, url: data.url, imagePath: data.path };
}

// ── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  if (!API_KEY) {
    console.error("ERROR: IMG_API_KEY is not set in .env.local");
    process.exit(1);
  }

  console.log(`Uploading ${PRODUCTS.length} product images to ${IMG_BASE_URL}…\n`);

  const results: UploadResult[] = [];
  const skipped: string[] = [];

  for (const product of PRODUCTS) {
    process.stdout.write(`  Uploading [${product.slug}]… `);
    const result = await uploadImage(product.slug, product.localImage);
    if (result) {
      results.push(result);
      console.log(`✓  ${result.url}`);
    } else {
      skipped.push(product.slug);
    }
    // Small delay to be polite to the upload server
    await new Promise((r) => setTimeout(r, 200));
  }

  console.log(`\n✓ ${results.length} uploaded, ${skipped.length} skipped\n`);

  if (results.length === 0) {
    console.log("Nothing to write.");
    process.exit(0);
  }

  // ── Generate SQL UPDATE file ─────────────────────────────────────────────
  const lines: string[] = [
    "-- SyloTea — Update product image URLs after uploading to img.sylotea.com",
    "-- Generated by src/scripts/upload-product-images.ts",
    "--",
    "-- Paste into phpMyAdmin → SQL tab → Go",
    "",
  ];

  for (const r of results) {
    lines.push(
      `UPDATE \`products\` SET \`image_url\` = '${escapeSql(r.url)}', \`image_path\` = '${escapeSql(r.imagePath)}' WHERE \`slug\` = '${escapeSql(r.slug)}';`,
    );
  }

  if (skipped.length > 0) {
    lines.push("");
    lines.push("-- The following slugs were SKIPPED (file not found or upload failed):");
    for (const s of skipped) {
      lines.push(`--   ${s}`);
    }
  }

  fs.writeFileSync(OUTPUT_SQL, lines.join("\n") + "\n", "utf8");
  console.log(`SQL file written to:\n  ${OUTPUT_SQL}`);
  console.log("\nNext step: paste that file into phpMyAdmin → SQL tab → Go");

  process.exit(0);
}

main().catch((err) => {
  console.error("Script failed:", err);
  process.exit(1);
});
