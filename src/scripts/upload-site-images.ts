/**
 * Uploads storefront images that are still served from public/img/
 * (logo, hero, about, backgrounds, category tiles, favicon) to
 * img.sylotea.com, then writes the returned URLs into the source files
 * that reference them.
 *
 * Product photos are already hosted (see 0003_update_image_urls_phpmyadmin.sql).
 * This script does not upload those again. It does copy those existing
 * URLs into src/data/products.ts so search still has an image when
 * public/img is left out of the deploy zip.
 *
 * Prerequisites:
 *   IMG_API_KEY must be set in .env.local
 *   SVG rasterizing needs @resvg/resvg-js (not a project dependency):
 *     npm install --no-save @resvg/resvg-js
 *
 * One-shot: after the source files point at img.sylotea.com, running this
 * again fails because the local /img paths are no longer in those files.
 *
 * Usage:
 *   npx tsx src/scripts/upload-site-images.ts
 *
 * Output:
 *   src/data/site-images.ts
 *   src/lib/db/migrations/0005_update_category_image_urls_phpmyadmin.sql
 *   plus in-place URL replacements in the storefront source files
 */

import { config as loadEnv } from "dotenv";

loadEnv({ path: ".env.local" });
loadEnv({ path: ".env" });

import { execFileSync } from "child_process";
import fs from "fs";
import path from "path";

const IMG_BASE_URL = "https://img.sylotea.com";
const API_KEY = process.env.IMG_API_KEY;
const ROOT = process.cwd();
const PUBLIC_DIR = path.resolve(ROOT, "public");
const SITE_IMAGES_TS = path.resolve(ROOT, "src/data/site-images.ts");
const CATEGORY_SQL = path.resolve(
  ROOT,
  "src/lib/db/migrations/0005_update_category_image_urls_phpmyadmin.sql",
);
const PRODUCT_SQL = path.resolve(
  ROOT,
  "src/lib/db/migrations/0003_update_image_urls_phpmyadmin.sql",
);
const PRODUCTS_TS = path.resolve(ROOT, "src/data/products.ts");

interface SiteImage {
  /** Stable key written into src/data/site-images.ts */
  key: string;
  /** Path under public/, starting with /img/. This is what source files mention. */
  localImage: string;
  /** When set, an UPDATE for the categories table is generated. */
  categorySlug?: string;
  /** Rasterize an SVG to PNG before upload. The host rejects SVG. */
  rasterizeSvg?: boolean;
  /** Upload this file instead of localImage (already a PNG/JPEG). */
  uploadFile?: string;
  /** Copy another key's hosted URL instead of uploading a second time. */
  sameAs?: string;
}

interface CachedUpload {
  url: string;
  imagePath: string;
}

const UPLOAD_CACHE = path.resolve(ROOT, "src/scripts/.site-image-upload-cache.json");

const SITE_IMAGES: SiteImage[] = [
  // img.sylotea.com accepts JPEG, PNG, and WEBP only. SVG is rasterized;
  // the favicon ICO is uploaded from a PNG export of the same icon.
  { key: "logoSvg", localImage: "/img/logo.svg", rasterizeSvg: true },
  { key: "logoPng", localImage: "/img/logo.png", sameAs: "logoSvg" },
  { key: "faviconIco", localImage: "/img/favicon.ico", uploadFile: "/img/favicon-from-ico.png" },
  { key: "faviconSvg", localImage: "/img/favicon.svg", sameAs: "faviconIco" },
  { key: "ogImage", localImage: "/img/tea-image.png" },
  { key: "carousel1", localImage: "/img/carousel-1.jpg" },
  { key: "carousel2", localImage: "/img/carousel-2.jpg" },
  { key: "productBg", localImage: "/img/product-bg.png" },
  { key: "videoBg", localImage: "/img/video-bg.jpg" },
  { key: "testimonialBg", localImage: "/img/testimonial-bg.jpg" },
  { key: "testimonial1", localImage: "/img/testimonial-1.jpg" },
  { key: "testimonial2", localImage: "/img/testimonial-2.jpg" },
  { key: "testimonial3", localImage: "/img/testimonial-3.jpg" },
  { key: "about1", localImage: "/img/about-1.jpg" },
  { key: "about2", localImage: "/img/about-2.jpg" },
  { key: "about3", localImage: "/img/about-3.jpg" },
  { key: "about4", localImage: "/img/about-4.jpg" },
  { key: "about5", localImage: "/img/about-5.jpg" },
  { key: "about6", localImage: "/img/about-6.jpg" },
  { key: "article", localImage: "/img/article.png" },
  { key: "owner", localImage: "/img/owner-of-sylotea.jpg" },
  { key: "teamAkib", localImage: "/img/about/akib.jpg" },
  { key: "teamAbsadi", localImage: "/img/about/absadi.jpg" },
  { key: "teamGazi", localImage: "/img/about/gazi.jpg" },
  { key: "categoryTea", localImage: "/img/product-categories/1.jpg", categorySlug: "tea" },
  { key: "categorySpices", localImage: "/img/product-categories/2.jpg", categorySlug: "spices" },
  { key: "categoryNuts", localImage: "/img/product-categories/3.jpg", categorySlug: "nuts-and-others" },
  { key: "categoryOil", localImage: "/img/product-categories/4.jpg", categorySlug: "oil" },
  { key: "categoryHoney", localImage: "/img/product-categories/5.jpg", categorySlug: "honey" },
  { key: "categorySugar", localImage: "/img/product-categories/6.jpg", categorySlug: "sugar-and-jaggery" },
  { key: "categoryGhee", localImage: "/img/product-categories/7.jpg", categorySlug: "ghee" },
  { key: "categoryDates", localImage: "/img/product-categories/8.jpg", categorySlug: "dates" },
  { key: "categoryRice", localImage: "/img/product-categories/9.jpg", categorySlug: "rice" },
];

/** Local product image path per slug — already uploaded; used only to rewrite products.ts. */
const PRODUCT_LOCAL_BY_SLUG: Record<string, string> = {
  "black-tea": "/img/tea/bold-black-tea.jpg",
  "green-tea": "/img/tea/green-tea.jpg",
  "masala-tea": "/img/tea/special-sylotea-tea.jpg",
  cloves: "/img/spices/cloves.jpg",
  cardamom: "/img/spices/cardamom.jpg",
  nutmeg: "/img/spices/nutmeg.jpg",
  "star-masala": "/img/spices/star-masala.jpg",
  "mix-masala": "/img/spices/mix-masala.jpg",
  cinnamon: "/img/spices/cinnamon.jpg",
  almond: "/img/nuts-and-others/almond.jpg",
  "chia-seeds": "/img/nuts-and-others/chia-seeds.jpg",
  "cashew-nut": "/img/nuts-and-others/cashew-nut.jpg",
  "roasted-cashew-nuts": "/img/nuts-and-others/roasted-cashew-nuts.jpg",
  "roasted-chinese-almonds": "/img/nuts-and-others/roasted-chinese-almonds.jpg",
  "raw-chinese-almonds": "/img/nuts-and-others/raw-chinese-almonds.jpg",
  "pistachio-nuts": "/img/nuts-and-others/pistachio-nuts.jpg",
  "black-cumin-oil": "/img/oil/black-cumin-oil.jpg",
  "coconut-oil": "/img/oil/coconut-oil.jpg",
  "olive-oil": "/img/oil/olive-oil.jpg",
  "linseed-oil": "/img/oil/linseed-oil.jpg",
  "ghani-broken-mustard-oil": "/img/oil/ghani-broken-mustard-oil.jpg",
  "sesame-oil": "/img/oil/sesame-oil.jpg",
  "natural-chak-honey": "/img/honey/natural-chak-honey.jpg",
  "mustard-flower-honey": "/img/honey/mustard-flower-honey.jpg",
  "lychee-flower-honey": "/img/honey/lychee-flower-honey.jpg",
  "black-cumin-flower-honey": "/img/honey/black-cumin-flower-honey.jpg",
  "red-sugar": "/img/sugar-and-jaggery/eed-sugar.jpg",
  "date-molasses": "/img/sugar-and-jaggery/date-molasses.jpg",
  "gawa-ghee": "/img/ghee/gawa-ghee.jpg",
  "cream-ghee": "/img/ghee/cream-ghee.jpg",
  butter: "/img/ghee/butter.jpg",
  "ajwa-date": "/img/dates/ajwa-date.jpg",
  "maryam-date": "/img/dates/maryam.jpg",
  "mabrum-date": "/img/dates/mabrum.jpg",
  "kurma-date": "/img/dates/kurma.jpg",
  "date-palm": "/img/dates/date-palm.jpg",
  "medjool-dates": "/img/dates/premium-date.jpg",
  "basmati-rice": "/img/rice/basmati-rice-long-grain.jpg",
  "chinigura-rice": "/img/rice/chinigura-rice.jpg",
  "katari-atop-rice": "/img/rice/katari-atop-rice.jpg",
};

interface UploadResult {
  key: string;
  localImage: string;
  url: string;
  imagePath: string;
  categorySlug?: string;
}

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
    ".svg": "image/svg+xml",
    ".ico": "image/x-icon",
  };
  return map[ext] ?? "application/octet-stream";
}

async function rasterizeSvgToPng(absolutePath: string): Promise<Uint8Array> {
  const { Resvg } = await import("@resvg/resvg-js");
  const svg = fs.readFileSync(absolutePath);
  const resvg = new Resvg(svg);
  return resvg.render().asPng();
}

function ensureFaviconPng(): void {
  const out = path.join(PUBLIC_DIR, "img", "favicon-from-ico.png");
  if (fs.existsSync(out)) return;
  const ico = path.join(PUBLIC_DIR, "img", "favicon.ico");
  const command = [
    "Add-Type -AssemblyName System.Drawing",
    `$img = [System.Drawing.Image]::FromFile('${ico.replace(/'/g, "''")}')`,
    `$img.Save('${out.replace(/'/g, "''")}', [System.Drawing.Imaging.ImageFormat]::Png)`,
    "$img.Dispose()",
  ].join("; ");
  execFileSync("powershell", ["-NoProfile", "-Command", command], { stdio: "inherit" });
}

function loadCache(): Record<string, CachedUpload> {
  if (!fs.existsSync(UPLOAD_CACHE)) return {};
  return JSON.parse(fs.readFileSync(UPLOAD_CACHE, "utf8")) as Record<string, CachedUpload>;
}

function saveCache(cache: Record<string, CachedUpload>): void {
  fs.writeFileSync(UPLOAD_CACHE, JSON.stringify(cache, null, 2) + "\n", "utf8");
}

async function uploadImage(item: SiteImage): Promise<UploadResult | null> {
  const sourcePath = item.uploadFile ?? item.localImage;
  const absolutePath = path.join(PUBLIC_DIR, sourcePath);
  if (!fs.existsSync(absolutePath)) {
    console.warn(`  ⚠  [${item.key}] File not found: ${absolutePath}`);
    return null;
  }

  let bytes: Uint8Array;
  let fileName: string;
  let mime: string;
  if (item.rasterizeSvg) {
    bytes = await rasterizeSvgToPng(absolutePath);
    fileName = `${path.basename(item.localImage, path.extname(item.localImage))}.png`;
    mime = "image/png";
  } else {
    bytes = fs.readFileSync(absolutePath);
    fileName = path.basename(sourcePath);
    mime = getMimeType(sourcePath);
  }

  const file = new File([new Uint8Array(bytes)], fileName, { type: mime });
  const formData = new FormData();
  formData.append("image", file);

  let res: Response;
  try {
    res = await fetch(`${IMG_BASE_URL}/upload.php`, {
      method: "POST",
      headers: { "X-API-Key": API_KEY! },
      body: formData,
    });
  } catch (err) {
    console.error(`  ✗  [${item.key}] Network error:`, err);
    return null;
  }

  if (res.status !== 201) {
    let detail = "";
    try {
      const j = (await res.json()) as { error?: string };
      detail = j.error ?? "";
    } catch {
      /* ignore */
    }
    console.error(`  ✗  [${item.key}] Upload failed (HTTP ${res.status}): ${detail}`);
    return null;
  }

  let data: { url?: string; path?: string };
  try {
    data = (await res.json()) as { url?: string; path?: string };
  } catch {
    console.error(`  ✗  [${item.key}] Invalid JSON response`);
    return null;
  }

  if (!data.url || !data.path) {
    console.error(`  ✗  [${item.key}] Missing url/path in response`);
    return null;
  }

  return {
    key: item.key,
    localImage: item.localImage,
    url: data.url,
    imagePath: data.path,
    categorySlug: item.categorySlug,
  };
}

function replaceInFile(relativeFile: string, from: string, to: string): void {
  const absolute = path.resolve(ROOT, relativeFile);
  const source = fs.readFileSync(absolute, "utf8");
  if (!source.includes(from)) {
    throw new Error(`Expected to find ${JSON.stringify(from)} in ${relativeFile}`);
  }
  const next = source.split(from).join(to);
  fs.writeFileSync(absolute, next, "utf8");
  console.log(`  updated ${relativeFile}`);
}

function placeUrls(byKey: Map<string, UploadResult>): void {
  const url = (key: string) => {
    const found = byKey.get(key);
    if (!found) throw new Error(`No uploaded URL for ${key}`);
    return found.url;
  };
  const q = (key: string) => JSON.stringify(url(key));

  replaceInFile("src/components/layout/Header.tsx", '"/img/logo.svg"', q("logoSvg"));
  replaceInFile("src/app/checkout/success/SuccessClient.tsx", '"/img/logo.svg"', q("logoSvg"));
  replaceInFile("src/app/layout.tsx", '"/img/favicon.ico"', q("faviconIco"));
  replaceInFile("src/app/layout.tsx", '"/img/favicon.svg"', q("faviconSvg"));
  replaceInFile("src/app/layout.tsx", '"/img/logo.svg"', q("logoSvg"));
  replaceInFile("src/lib/seo.ts", '"/img/logo.svg"', q("logoSvg"));
  replaceInFile(
    "src/lib/email.ts",
    "`${EMAIL_SITE_URL}/img/logo.png`",
    q("logoPng"),
  );
  replaceInFile("src/data/site.ts", '"https://www.sylotea.com/img/tea-image.png"', q("ogImage"));

  replaceInFile("src/components/home/HeroCarousel.tsx", '"/img/carousel-1.jpg"', q("carousel1"));
  replaceInFile("src/components/home/HeroCarousel.tsx", '"/img/carousel-2.jpg"', q("carousel2"));
  replaceInFile("src/components/home/TestimonialsSection.tsx", '"/img/testimonial-1.jpg"', q("testimonial1"));
  replaceInFile("src/components/home/TestimonialsSection.tsx", '"/img/testimonial-2.jpg"', q("testimonial2"));
  replaceInFile("src/components/home/TestimonialsSection.tsx", '"/img/testimonial-3.jpg"', q("testimonial3"));
  replaceInFile("src/components/home/AboutSection.tsx", '"/img/about-1.jpg"', q("about1"));
  replaceInFile("src/components/home/AboutSection.tsx", '"/img/about-2.jpg"', q("about2"));
  replaceInFile("src/components/home/AboutSection.tsx", '"/img/about-3.jpg"', q("about3"));
  replaceInFile("src/components/home/AboutSection.tsx", '"/img/about-4.jpg"', q("about4"));
  replaceInFile("src/components/home/AboutSection.tsx", '"/img/about-5.jpg"', q("about5"));
  replaceInFile("src/components/home/AboutSection.tsx", '"/img/about-6.jpg"', q("about6"));
  replaceInFile("src/components/home/ArticleSection.tsx", '"/img/article.png"', q("article"));
  replaceInFile("src/app/about/page.tsx", '"/img/about/akib.jpg"', q("teamAkib"));
  replaceInFile("src/app/about/page.tsx", '"/img/about/absadi.jpg"', q("teamAbsadi"));
  replaceInFile("src/app/about/page.tsx", '"/img/about/gazi.jpg"', q("teamGazi"));
  replaceInFile("src/app/about/page.tsx", '"/img/owner-of-sylotea.jpg"', q("owner"));

  replaceInFile("src/data/categories.ts", '"/img/product-categories/1.jpg"', q("categoryTea"));
  replaceInFile("src/data/categories.ts", '"/img/product-categories/2.jpg"', q("categorySpices"));
  replaceInFile("src/data/categories.ts", '"/img/product-categories/3.jpg"', q("categoryNuts"));
  replaceInFile("src/data/categories.ts", '"/img/product-categories/4.jpg"', q("categoryOil"));
  replaceInFile("src/data/categories.ts", '"/img/product-categories/5.jpg"', q("categoryHoney"));
  replaceInFile("src/data/categories.ts", '"/img/product-categories/6.jpg"', q("categorySugar"));
  replaceInFile("src/data/categories.ts", '"/img/product-categories/7.jpg"', q("categoryGhee"));
  replaceInFile("src/data/categories.ts", '"/img/product-categories/8.jpg"', q("categoryDates"));
  replaceInFile("src/data/categories.ts", '"/img/product-categories/9.jpg"', q("categoryRice"));

  replaceInFile(
    "src/lib/db/migrations/0004_categories_and_stock_phpmyadmin.sql",
    "'/img/product-categories/1.jpg'",
    `'${escapeSql(url("categoryTea"))}'`,
  );
  replaceInFile(
    "src/lib/db/migrations/0004_categories_and_stock_phpmyadmin.sql",
    "'/img/product-categories/2.jpg'",
    `'${escapeSql(url("categorySpices"))}'`,
  );
  replaceInFile(
    "src/lib/db/migrations/0004_categories_and_stock_phpmyadmin.sql",
    "'/img/product-categories/3.jpg'",
    `'${escapeSql(url("categoryNuts"))}'`,
  );
  replaceInFile(
    "src/lib/db/migrations/0004_categories_and_stock_phpmyadmin.sql",
    "'/img/product-categories/4.jpg'",
    `'${escapeSql(url("categoryOil"))}'`,
  );
  replaceInFile(
    "src/lib/db/migrations/0004_categories_and_stock_phpmyadmin.sql",
    "'/img/product-categories/5.jpg'",
    `'${escapeSql(url("categoryHoney"))}'`,
  );
  replaceInFile(
    "src/lib/db/migrations/0004_categories_and_stock_phpmyadmin.sql",
    "'/img/product-categories/6.jpg'",
    `'${escapeSql(url("categorySugar"))}'`,
  );
  replaceInFile(
    "src/lib/db/migrations/0004_categories_and_stock_phpmyadmin.sql",
    "'/img/product-categories/7.jpg'",
    `'${escapeSql(url("categoryGhee"))}'`,
  );
  replaceInFile(
    "src/lib/db/migrations/0004_categories_and_stock_phpmyadmin.sql",
    "'/img/product-categories/8.jpg'",
    `'${escapeSql(url("categoryDates"))}'`,
  );
  replaceInFile(
    "src/lib/db/migrations/0004_categories_and_stock_phpmyadmin.sql",
    "'/img/product-categories/9.jpg'",
    `'${escapeSql(url("categoryRice"))}'`,
  );

  const cssSwaps: Array<[string, string]> = [
    ["url('/img/carousel-1.jpg')", `url('${url("carousel1")}')`],
    ["url('/img/product-bg.png')", `url('${url("productBg")}')`],
    ["url('/img/video-bg.jpg')", `url('${url("videoBg")}')`],
    ["url('/img/testimonial-bg.jpg')", `url('${url("testimonialBg")}')`],
  ];
  for (const [from, to] of cssSwaps) {
    replaceInFile("src/app/globals.css", from, to);
  }

  // Hosted favicon may be converted away from SVG. Drop a stale MIME type.
  const faviconUrl = url("faviconSvg");
  if (!faviconUrl.endsWith(".svg")) {
    const layoutPath = path.resolve(ROOT, "src/app/layout.tsx");
    const layout = fs.readFileSync(layoutPath, "utf8");
    const stale = `{ url: ${q("faviconSvg")}, type: "image/svg+xml" }`;
    const fresh = `{ url: ${q("faviconSvg")} }`;
    if (layout.includes(stale)) {
      fs.writeFileSync(layoutPath, layout.replace(stale, fresh), "utf8");
      console.log("  updated src/app/layout.tsx (favicon type)");
    }
  }
}

function writeSiteImagesModule(results: UploadResult[]): void {
  const lines = [
    "/**",
    " * Hosted storefront images on img.sylotea.com.",
    " * Generated by src/scripts/upload-site-images.ts — do not edit by hand.",
    " * Product photos live on products.image_url (migration 0003), not here.",
    " */",
    "",
    "export const siteImages = {",
  ];
  for (const result of results) {
    lines.push(`  ${result.key}: ${JSON.stringify(result.url)},`);
  }
  lines.push("} as const;", "");
  fs.writeFileSync(SITE_IMAGES_TS, lines.join("\n"), "utf8");
  console.log(`\nWrote ${path.relative(ROOT, SITE_IMAGES_TS)}`);
}

function writeCategorySql(results: UploadResult[]): void {
  const categories = results.filter((r) => r.categorySlug);
  const lines = [
    "-- SyloTea — Point category tiles at img.sylotea.com",
    "-- Generated by src/scripts/upload-site-images.ts",
    "--",
    "-- Run this if migration 0004 already inserted the local /img/product-categories paths.",
    "-- Paste into phpMyAdmin → SQL tab → Go",
    "-- A fresh database that runs the updated 0004 file does not need this.",
    "",
  ];
  for (const row of categories) {
    lines.push(
      `UPDATE \`categories\` SET \`image_url\` = '${escapeSql(row.url)}', \`image_path\` = '${escapeSql(row.imagePath)}' WHERE \`slug\` = '${escapeSql(row.categorySlug!)}';`,
    );
  }
  fs.writeFileSync(CATEGORY_SQL, lines.join("\n") + "\n", "utf8");
  console.log(`Wrote ${path.relative(ROOT, CATEGORY_SQL)}`);
}

function applyExistingProductUrls(): void {
  if (!fs.existsSync(PRODUCT_SQL)) {
    console.warn("Product image SQL not found; left products.ts image paths unchanged.");
    return;
  }
  const sql = fs.readFileSync(PRODUCT_SQL, "utf8");
  let source = fs.readFileSync(PRODUCTS_TS, "utf8");
  const re =
    /SET `image_url` = '([^']+)'.*?WHERE `slug` = '([^']+)'/g;
  let updated = 0;
  for (const match of sql.matchAll(re)) {
    const imageUrl = match[1];
    const slug = match[2];
    const local = PRODUCT_LOCAL_BY_SLUG[slug];
    if (!local) {
      console.warn(`  ⚠  No local path mapped for product slug ${slug}`);
      continue;
    }
    const from = `image: "${local}"`;
    const to = `image: "${imageUrl}"`;
    if (!source.includes(from)) {
      if (source.includes(to)) continue;
      console.warn(`  ⚠  products.ts has no ${from}`);
      continue;
    }
    source = source.replace(from, to);
    updated += 1;
  }
  fs.writeFileSync(PRODUCTS_TS, source, "utf8");
  console.log(`Updated ${updated} product image URLs in src/data/products.ts`);
}

async function main() {
  if (!API_KEY) {
    console.error("ERROR: IMG_API_KEY is not set in .env.local");
    process.exit(1);
  }

  ensureFaviconPng();

  console.log(`Uploading ${SITE_IMAGES.length} site images to ${IMG_BASE_URL}…\n`);

  const cache = loadCache();
  const results: UploadResult[] = [];
  const skipped: string[] = [];

  for (const item of SITE_IMAGES) {
    if (item.sameAs) continue;

    const cached = cache[item.key];
    if (cached?.url && cached.imagePath) {
      results.push({
        key: item.key,
        localImage: item.localImage,
        url: cached.url,
        imagePath: cached.imagePath,
        categorySlug: item.categorySlug,
      });
      console.log(`  cached [${item.key}] ${cached.url}`);
      continue;
    }

    process.stdout.write(`  Uploading [${item.key}]… `);
    const result = await uploadImage(item);
    if (result) {
      results.push(result);
      cache[item.key] = { url: result.url, imagePath: result.imagePath };
      saveCache(cache);
      console.log(`✓  ${result.url}`);
    } else {
      skipped.push(item.key);
    }
    await new Promise((r) => setTimeout(r, 200));
  }

  const byUploaded = new Map(results.map((r) => [r.key, r]));
  for (const item of SITE_IMAGES) {
    if (!item.sameAs) continue;
    const source = byUploaded.get(item.sameAs);
    if (!source) {
      skipped.push(item.key);
      console.error(`  ✗  [${item.key}] missing source ${item.sameAs}`);
      continue;
    }
    results.push({
      key: item.key,
      localImage: item.localImage,
      url: source.url,
      imagePath: source.imagePath,
      categorySlug: item.categorySlug,
    });
    console.log(`  alias [${item.key}] → ${item.sameAs}`);
  }

  console.log(`\n✓ ${results.length} uploaded, ${skipped.length} skipped\n`);

  if (skipped.length > 0) {
    console.error("Refusing to rewrite source files because some uploads failed:");
    for (const key of skipped) console.error(`  - ${key}`);
    process.exit(1);
  }

  writeSiteImagesModule(results);
  writeCategorySql(results);

  const byKey = new Map(results.map((r) => [r.key, r]));
  console.log("\nPlacing URLs in source files…");
  placeUrls(byKey);
  applyExistingProductUrls();

  console.log("\nNext step: if categories were already seeded, run 0005 in phpMyAdmin.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Script failed:", err);
  process.exit(1);
});
