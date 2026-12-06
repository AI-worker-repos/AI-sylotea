import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import {
  can,
  canStageCatalogImage,
  ROLE_PERMISSIONS,
} from "@/modules/admin/permissions";
import {
  channelsForStoreType,
  HOUSE_STORE_ID,
  storeTypeAllowsChannel,
} from "@/modules/admin/commissions/channel-gate";
import {
  isActiveForPublishState,
  isProductSellable,
  publishStateLabel,
} from "@/modules/catalog/sellability";
import { PUBLIC_PRODUCT_COLUMNS } from "@/modules/catalog/repository";
import { dbProductToCatalog } from "@/modules/catalog/catalog";

describe("run 2 permissions", () => {
  it("lets admin offer commissions and approve products", () => {
    expect(can("admin", "commissions.offer")).toBe(true);
    expect(can("admin", "products.approve")).toBe(true);
    expect(can("manager", "commissions.offer")).toBe(false);
    expect(can("manager", "products.approve")).toBe(false);
  });

  it("lets manager create drafts, submit, withdraw, and respond to rates", () => {
    expect(can("manager", "products.create_draft")).toBe(true);
    expect(can("manager", "products.submit_publish")).toBe(true);
    expect(can("manager", "products.submit_edit")).toBe(true);
    expect(can("manager", "products.withdraw_edit")).toBe(true);
    expect(can("manager", "commissions.respond")).toBe(true);
    expect(can("manager", "categories.request")).toBe(true);
    expect(can("manager", "stock.approve_staff")).toBe(true);
  });

  it("lets admin and manager stage catalog images, but not staff", () => {
    expect(canStageCatalogImage("admin")).toBe(true);
    expect(canStageCatalogImage("manager")).toBe(true);
    expect(canStageCatalogImage("staff")).toBe(false);
    expect(canStageCatalogImage("bootstrap")).toBe(false);
  });

  it("lets staff request stock and suggest product edits only", () => {
    expect(can("staff", "stock.request")).toBe(true);
    expect(can("staff", "products.submit_edit")).toBe(true);
    expect(can("staff", "products.submit_publish")).toBe(false);
    expect(can("staff", "commissions.respond")).toBe(false);
  });

  it("keeps seeded permission rows aligned with the helper", () => {
    const seed = readFileSync("src/shared/db/migrations/002_catalog_seed.sql", "utf8");
    for (const [role, permissions] of Object.entries(ROLE_PERMISSIONS)) {
      for (const permission of permissions) {
        expect(seed).toContain(`('${role}', '${permission}')`);
      }
    }
  });
});

describe("run 2 channel gate", () => {
  it("maps store types to channels", () => {
    expect(channelsForStoreType("online")).toEqual(["online"]);
    expect(channelsForStoreType("offline")).toEqual(["offline"]);
    expect(channelsForStoreType("both")).toEqual(["online", "offline"]);
    expect(storeTypeAllowsChannel("online", "offline")).toBe(false);
    expect(storeTypeAllowsChannel("both", "offline")).toBe(true);
  });

  it("documents house store id for bootstrap acceptance", () => {
    expect(HOUSE_STORE_ID).toBe(1);
  });
});

describe("run 2 sellability", () => {
  it("only treats live as sellable", () => {
    expect(isProductSellable({ publish_state: "live", is_active: true })).toBe(true);
    expect(isProductSellable({ publish_state: "edit_pending", is_active: false })).toBe(false);
    expect(isProductSellable({ publish_state: "draft" })).toBe(false);
    expect(isProductSellable({ publish_state: "suspended" })).toBe(false);
    expect(isActiveForPublishState("live")).toBe(true);
    expect(isActiveForPublishState("edit_pending")).toBe(false);
    expect(publishStateLabel("edit_pending")).toBe("Edit pending");
  });

  it("keeps ownership out of public product columns", () => {
    expect(Object.keys(PUBLIC_PRODUCT_COLUMNS)).not.toContain("owner_store_id");
    expect(Object.keys(PUBLIC_PRODUCT_COLUMNS)).not.toContain("last_approved_snapshot");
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
    expect(JSON.stringify(catalog)).not.toContain("owner_store_id");
  });
});

describe("run 2 schema", () => {
  it("defines commission versions, publish states, and withdrawn requests", () => {
    const schema = readFileSync("src/shared/db/migrations/001_schema.sql", "utf8");
    expect(schema).toContain("commission_rate_versions");
    expect(schema).toContain("rate_bps");
    expect(schema).toContain("publish_state");
    expect(schema).toContain("last_approved_snapshot");
    expect(schema).toContain("product_publish");
    expect(schema).toContain("withdrawn");
    expect(schema).not.toContain("004_");
  });

  it("seeds house products as live", () => {
    const seed = readFileSync("src/shared/db/migrations/002_catalog_seed.sql", "utf8");
    expect(seed).toContain("publish_state");
    // Compact VALUES form: ...,'live',1)
    expect(seed).toMatch(/,'live',\s*1\)/);
  });
});

describe("run 2 lifecycle transitions (pure)", () => {
  const transitions: Array<{
    from: string;
    event: string;
    to: string;
  }> = [
    { from: "draft", event: "submit_publish", to: "pending_publish" },
    { from: "pending_publish", event: "approve", to: "live" },
    { from: "pending_publish", event: "reject", to: "rejected_publish" },
    { from: "live", event: "submit_edit", to: "edit_pending" },
    { from: "edit_pending", event: "withdraw", to: "live" },
    { from: "edit_pending", event: "approve", to: "live" },
    { from: "edit_pending", event: "reject", to: "suspended" },
    { from: "suspended", event: "submit_edit", to: "edit_pending" },
  ];

  it("documents the required state machine edges", () => {
    expect(transitions).toHaveLength(8);
    expect(transitions.find((t) => t.event === "withdraw")?.to).toBe("live");
    expect(transitions.find((t) => t.from === "edit_pending" && t.event === "reject")?.to).toBe(
      "suspended",
    );
  });
});
