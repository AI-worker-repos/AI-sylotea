import fs from "fs";
import path from "path";

/** Map old import paths → new module/shared paths */
const REPLACEMENTS = [
  ["@/lib/db/queries", "@/shared/db/queries"], // barrel — temporary until callers updated
  ["@/lib/db/schema", "@/shared/db/schema"],
  ["@/lib/db/index", "@/shared/db/client"],
  ['@/lib/db"', '@/shared/db/client"'],
  ["@/lib/db'", "@/shared/db/client'"],
  ["@/lib/env.server", "@/shared/config/env.server"],
  ["@/data/site", "@/shared/config/site"],
  ["@/data/delivery", "@/shared/config/delivery"],
  ["@/data/bd-locations", "@/shared/config/bd-locations"],
  ["@/data/site-images", "@/shared/config/site-images"],
  ["@/data/products", "@/modules/catalog/seed/products"],
  ["@/data/categories", "@/modules/catalog/seed/categories"],
  ["@/lib/money", "@/shared/lib/money"],
  ["@/lib/totals", "@/shared/lib/totals"],
  ["@/lib/seo", "@/shared/lib/seo"],
  ["@/lib/catalog", "@/modules/catalog/catalog"],
  ["@/lib/shop-filters", "@/modules/catalog/shop-filters"],
  ["@/lib/cart-store", "@/modules/cart/cart-store"],
  ["@/lib/order-schema", "@/modules/orders/order-schema"],
  ["@/lib/stock", "@/modules/stock/stock"],
  ["@/lib/admin-auth", "@/modules/admin/auth"],
  ["@/lib/admin-session", "@/modules/admin/session"],
  ["@/lib/admin-password", "@/modules/admin/password"],
  ["@/lib/apply-catalog-request", "@/modules/admin/apply-catalog-request"],
  ["@/lib/email", "@/modules/communications/email"],
  ["@/lib/img-host", "@/modules/media/img-host"],
  ["@/lib/invoice-pdf", "@/modules/media/invoice-pdf"],
  ["@/lib/invoice-token", "@/modules/media/invoice-token"],
  ["@/lib/invoice-types", "@/modules/media/invoice-types"],
  ["@/lib/create-and-store-invoice", "@/modules/media/create-and-store-invoice"],
  ["@/components/ui/", "@/shared/ui/"],
  ["@/components/invoice/", "@/modules/media/ui/"],
  ["@/components/cart/", "@/modules/cart/ui/"],
  ["@/components/checkout/", "@/modules/orders/ui/"],
  ["@/components/shop/", "@/modules/catalog/ui/"],
  ["@/components/admin/", "@/modules/admin/ui/"],
];

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === ".next") continue;
      walk(full, out);
    } else if (/\.(ts|tsx|mjs|js)$/.test(entry.name)) {
      out.push(full);
    }
  }
  return out;
}

const files = [
  ...walk("src"),
  ...walk("scripts").filter((f) => !f.includes("rewrite-imports") && !f.includes("split-repositories")),
];

let changed = 0;
for (const file of files) {
  let text = fs.readFileSync(file, "utf8");
  const before = text;
  for (const [from, to] of REPLACEMENTS) {
    text = text.split(from).join(to);
  }
  // Relative imports inside shared/db that pointed at ./schema stay valid
  if (file.includes(`${path.sep}shared${path.sep}db${path.sep}client.ts`)) {
    text = text.replace(/from ["']\.\/index["']/, 'from "./client"');
  }
  if (text !== before) {
    fs.writeFileSync(file, text);
    changed++;
  }
}

console.log(`Updated imports in ${changed} files`);
