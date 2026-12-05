import fs from "fs";

const queries = fs.readFileSync("src/lib/db/queries.ts", "utf8");
const lines = queries.split("\n");

const catalogHeader = `/**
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
`;

const ordersHeader = `/**
 * Orders repository — order writes, reads, status, payment, dashboard stats.
 */
import { db } from "@/shared/db/client";
import {
  orders,
  order_lines,
  product_variants,
} from "@/shared/db/schema";
import type {
  OrderStatus,
  SaleChannel,
} from "@/shared/db/schema";
import {
  eq,
  and,
  or,
  desc,
  sql,
  ne,
  like,
  count,
  sum,
} from "drizzle-orm";
`;

const stockHeader = `/**
 * Stock repository — variant availability and quantity helpers.
 */
import { db } from "@/shared/db/client";
import {
  products,
  product_variants,
} from "@/shared/db/schema";
import {
  eq,
  and,
  or,
  lte,
  inArray,
  asc,
  isNotNull,
} from "drizzle-orm";
`;

const adminHeader = `/**
 * Admin repository — admin users and catalog change requests.
 */
import { db } from "@/shared/db/client";
import {
  admin_users,
  catalog_change_requests,
} from "@/shared/db/schema";
import type {
  AdminRole,
  AdminUser,
  ChangeRequestEntity,
  ChangeRequestAction,
  ChangeRequestStatus,
  CatalogChangeRequest,
} from "@/shared/db/schema";
import {
  eq,
  and,
  desc,
  count,
  inArray,
  asc,
} from "drizzle-orm";
`;

// Line ranges are 0-indexed; match original queries.ts section boundaries
const catalogBody = lines.slice(47, 391).join("\n");
const ordersBody = lines.slice(392, 890).join("\n");
const stockBody = lines.slice(891, 966).join("\n");
const adminBody = lines.slice(967).join("\n");

fs.writeFileSync(
  "src/modules/catalog/repository.ts",
  `${catalogHeader}\n${catalogBody}\n`,
);
fs.writeFileSync(
  "src/modules/orders/repository.ts",
  `${ordersHeader}\n${ordersBody}\n`,
);
fs.writeFileSync(
  "src/modules/stock/repository.ts",
  `${stockHeader}\n${stockBody}\n`,
);
fs.writeFileSync(
  "src/modules/admin/repository.ts",
  `${adminHeader}\n${adminBody}\n`,
);

console.log("Wrote catalog/orders/stock/admin repositories");
