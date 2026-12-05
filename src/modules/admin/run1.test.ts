import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { managerCreatedAudit } from "@/modules/admin/audit";
import { can, resolveStaffStoreId, ROLE_PERMISSIONS } from "@/modules/admin/permissions";
import { assertAdminStoreInvariant } from "@/modules/admin/repository";
import { canReadProduct } from "@/modules/admin/scope";
import { dbProductToCatalog } from "@/modules/catalog/catalog";
import { PUBLIC_PRODUCT_COLUMNS } from "@/modules/catalog/repository";

describe("run 1 permissions and ownership", () => {
  it("lets only an admin create a manager", () => {
    expect(can("admin", "managers.create")).toBe(true);
    expect(can("manager", "managers.create")).toBe(false);
    expect(can("staff", "managers.create")).toBe(false);
    expect(can("bootstrap", "managers.create")).toBe(false);
  });

  it("lets a manager create staff only for their own store", () => {
    expect(can("manager", "staff.create")).toBe(true);
    expect(can("staff", "staff.create")).toBe(false);
    expect(
      resolveStaffStoreId({ role: "manager", storeId: 4 }, 4),
    ).toEqual({ ok: true, storeId: 4 });
    expect(resolveStaffStoreId({ role: "manager", storeId: 4 }, 9).ok).toBe(false);
    expect(resolveStaffStoreId({ role: "staff", storeId: 4 }, 4).ok).toBe(false);
    expect(resolveStaffStoreId({ role: "admin", storeId: null }, 4)).toEqual({
      ok: true,
      storeId: 4,
    });
  });

  it("hides another store's product from a manager and from staff", () => {
    expect(canReadProduct({ role: "admin", storeId: null }, 9)).toBe(true);
    expect(canReadProduct({ role: "manager", storeId: 4 }, 4)).toBe(true);
    expect(canReadProduct({ role: "manager", storeId: 4 }, 9)).toBe(false);
    expect(canReadProduct({ role: "staff", storeId: 4 }, 4)).toBe(false);
  });

  it("writes a manager-creation audit payload with no password", () => {
    const row = managerCreatedAudit({
      userId: 3,
      username: "rahim",
      name: "Rahim",
      storeId: 2,
      storeName: "Rahim Store",
      storeType: "both",
    });
    const encoded = JSON.stringify(row);
    expect(row.action).toBe("manager.create");
    expect(row.entityId).toBe("2");
    expect(encoded).not.toContain("password");
    expect(row.newValues).not.toHaveProperty("password");
    expect(row.newValues).not.toHaveProperty("passwordHash");
  });

  it("keeps the seeded permission rows aligned with the helper", () => {
    const seed = readFileSync("src/shared/db/migrations/002_catalog_seed.sql", "utf8");
    for (const [role, permissions] of Object.entries(ROLE_PERMISSIONS)) {
      for (const permission of permissions) {
        expect(seed).toContain(`('${role}', '${permission}')`);
      }
    }
    // Run 2–3: staff stock/edit suggestions + offline.record.
    expect(ROLE_PERMISSIONS.staff).toEqual([
      "stock.request",
      "products.submit_edit",
      "offline.record",
    ]);
  });
});

describe("storefront product shape", () => {
  it("does not include the owning store", () => {
    expect(Object.keys(PUBLIC_PRODUCT_COLUMNS)).not.toContain("owner_store_id");
    const catalog = dbProductToCatalog({
      id: 1,
      slug: "black-tea",
      name: "Black Tea",
      description: "Leaf",
      category_slug: "tea",
      image_url: "/img/logo.png",
      image_path: null,
      is_active: true,
      is_featured: false,
      sort_order: 1,
      publish_state: "live",
      created_at: new Date("2026-01-01T00:00:00Z"),
      updated_at: new Date("2026-01-01T00:00:00Z"),
      variants: [],
    });
    expect(catalog).not.toHaveProperty("owner_store_id");
    expect(JSON.stringify(catalog)).not.toContain("owner_store_id");
    expect(JSON.stringify(catalog)).not.toContain("store");
  });
});

describe("fresh schema", () => {
  it("replaces super_admin and makes the audit log append-only", () => {
    const schema = readFileSync("src/shared/db/migrations/001_schema.sql", "utf8");
    expect(schema).toContain("enum('admin','manager','staff')");
    expect(schema).not.toContain("super_admin");
    expect(schema).toContain("owner_store_id");
    expect(schema).toContain("audit_log_no_update");
    expect(schema).toContain("audit_log_no_delete");
    expect(schema).toContain("audit_log is append-only");
  });

  it("omits chk_admin_store (MariaDB forbids CHECK on FK columns)", () => {
    const schema = readFileSync("src/shared/db/migrations/001_schema.sql", "utf8");
    expect(schema).not.toContain("chk_admin_store");
    expect(schema).toContain("admin_users_store_fk");
  });
});

describe("admin store invariant", () => {
  it("allows admin without store and manager/staff with store", () => {
    expect(() => assertAdminStoreInvariant("admin", null)).not.toThrow();
    expect(() => assertAdminStoreInvariant("manager", 1)).not.toThrow();
    expect(() => assertAdminStoreInvariant("staff", 2)).not.toThrow();
  });

  it("rejects admin with store or manager/staff without store", () => {
    expect(() => assertAdminStoreInvariant("admin", 1)).toThrow(/must not have/);
    expect(() => assertAdminStoreInvariant("manager", null)).toThrow(/require/);
    expect(() => assertAdminStoreInvariant("staff", undefined)).toThrow(/require/);
  });
});
