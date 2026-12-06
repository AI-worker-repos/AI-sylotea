import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { splitCartByStore } from "@/modules/orders/split-cart";
import {
  computeMultiStoreTotals,
  resolveStoreDeliveryCharge,
} from "@/modules/orders/multi-store-totals";
import { computeCommissionSnapshot } from "@/modules/orders/commission-snapshot";
import { rollupParentStatus } from "@/modules/orders/update-shipment-status";
import { can, canAccessOnlineShipments, ROLE_PERMISSIONS } from "@/modules/admin/permissions";
import { PUBLIC_PRODUCT_COLUMNS } from "@/modules/catalog/repository";

describe("run 3 split cart", () => {
  it("groups by owner_store_id and assigns 1-based shipment indexes", () => {
    const groups = splitCartByStore([
      {
        productId: 1,
        name: "A",
        variantLabel: "250g",
        price: 200,
        qty: 1,
        ownerStoreId: 5,
      },
      {
        productId: 2,
        name: "B",
        variantLabel: "250g",
        price: 100,
        qty: 2,
        ownerStoreId: 1,
      },
      {
        productId: 3,
        name: "C",
        variantLabel: "1kg",
        price: 50,
        qty: 1,
        ownerStoreId: 5,
      },
    ]);
    expect(groups).toHaveLength(2);
    expect(groups[0].storeId).toBe(1);
    expect(groups[0].shipmentIndex).toBe(1);
    expect(groups[0].merchandiseSubtotal).toBe(200);
    expect(groups[1].storeId).toBe(5);
    expect(groups[1].shipmentIndex).toBe(2);
    expect(groups[1].merchandiseSubtotal).toBe(250);
  });

  it("keeps a single-store cart as one shipment", () => {
    const groups = splitCartByStore([
      {
        productId: 1,
        name: "A",
        variantLabel: "250g",
        price: 200,
        qty: 2,
        ownerStoreId: 1,
      },
    ]);
    expect(groups).toHaveLength(1);
    expect(groups[0].shipmentIndex).toBe(1);
  });
});

describe("run 3 multi-store totals", () => {
  it("applies free threshold per store merchandise only", () => {
    expect(
      resolveStoreDeliveryCharge(500, {
        chargeBdt: 100,
        freeDeliveryThresholdBdt: 1000,
      }),
    ).toBe(100);
    expect(
      resolveStoreDeliveryCharge(1000, {
        chargeBdt: 100,
        freeDeliveryThresholdBdt: 1000,
      }),
    ).toBe(0);
    expect(
      resolveStoreDeliveryCharge(5000, {
        chargeBdt: 100,
        freeDeliveryThresholdBdt: 0,
      }),
    ).toBe(100);
  });

  it("sums per-store zone charges for parent delivery", () => {
    const groups = splitCartByStore([
      {
        productId: 1,
        name: "A",
        variantLabel: "250g",
        price: 2000,
        qty: 1,
        ownerStoreId: 1,
      },
      {
        productId: 2,
        name: "B",
        variantLabel: "250g",
        price: 500,
        qty: 1,
        ownerStoreId: 2,
      },
    ]);
    const rates = new Map([
      [
        1,
        {
          storeId: 1,
          zone: "dhaka" as const,
          chargeBdt: 120,
          freeDeliveryThresholdBdt: 3000,
        },
      ],
      [
        2,
        {
          storeId: 2,
          zone: "dhaka" as const,
          chargeBdt: 80,
          freeDeliveryThresholdBdt: 0,
        },
      ],
    ]);
    // Store 1 merch 2000 < 3000 → 120; store 2 → 80; parent delivery 200
    const totals = computeMultiStoreTotals(groups, "dhaka", rates);
    expect(totals.subtotal).toBe(2500);
    expect(totals.deliveryCharge).toBe(200);
    expect(totals.total).toBe(2700);
    expect(totals.shipmentCount).toBe(2);
  });
});

describe("run 3 commission snapshot", () => {
  it("excludes delivery and floors platform share", () => {
    const snap = computeCommissionSnapshot(1000, 1250); // 12.5%
    expect(snap.rateBps).toBe(1250);
    expect(snap.commissionBase).toBe(1000);
    expect(snap.platformShare).toBe(125);
    expect(snap.managerNet).toBe(875);
  });
});

describe("run 3 parent status rollup", () => {
  it("sets delivered when all terminal and at least one delivered", () => {
    expect(rollupParentStatus(["delivered", "delivered"])).toBe("delivered");
    expect(rollupParentStatus(["delivered", "cancelled"])).toBe("delivered");
    expect(rollupParentStatus(["cancelled", "cancelled"])).toBe("cancelled");
  });

  it("mirrors intermediate shipment progress for customer-visible parent status", () => {
    expect(rollupParentStatus(["pending"])).toBe("pending");
    expect(rollupParentStatus(["confirmed"])).toBe("confirmed");
    expect(rollupParentStatus(["processing"])).toBe("processing");
    expect(rollupParentStatus(["shipped"])).toBe("shipped");
    // Mixed: least-progressed active shipment wins
    expect(rollupParentStatus(["shipped", "delivered"])).toBe("shipped");
    expect(rollupParentStatus(["confirmed", "shipped"])).toBe("confirmed");
    expect(rollupParentStatus(["shipped", "cancelled"])).toBe("shipped");
  });
});

describe("run 3 permissions and ownership", () => {
  it("grants manager delivery + shipment + offline keys", () => {
    expect(can("manager", "delivery.manage_own")).toBe(true);
    expect(can("manager", "orders.read_own_shipments")).toBe(true);
    expect(can("manager", "orders.update_own_shipments")).toBe(true);
    expect(can("manager", "offline.record")).toBe(true);
    expect(can("staff", "offline.record")).toBe(true);
    expect(can("staff", "orders.read_own_shipments")).toBe(false);
  });

  it("requires staff online-order flag for shipment access", () => {
    expect(
      canAccessOnlineShipments({ role: "staff", canManageOnlineOrders: false }),
    ).toBe(false);
    expect(
      canAccessOnlineShipments({ role: "staff", canManageOnlineOrders: true }),
    ).toBe(true);
    expect(canAccessOnlineShipments({ role: "manager" })).toBe(true);
  });

  it("keeps seed permissions aligned", () => {
    const seed = readFileSync("src/shared/db/migrations/002_catalog_seed.sql", "utf8");
    for (const [role, permissions] of Object.entries(ROLE_PERMISSIONS)) {
      for (const permission of permissions) {
        expect(seed).toContain(`('${role}', '${permission}')`);
      }
    }
    expect(seed).toContain("store_delivery_rates");
    expect(seed).toContain("'sylhet-city'");
  });

  it("keeps ownership out of public product columns", () => {
    expect(Object.keys(PUBLIC_PRODUCT_COLUMNS)).not.toContain("owner_store_id");
  });
});

describe("run 3 schema seed", () => {
  it("defines shipments, delivery rates, and staff grant in 001", () => {
    const schema = readFileSync("src/shared/db/migrations/001_schema.sql", "utf8");
    expect(schema).toContain("CREATE TABLE `order_shipments`");
    expect(schema).toContain("CREATE TABLE `store_delivery_rates`");
    expect(schema).toContain("`can_manage_online_orders`");
    expect(schema).toContain("`shipment_id`");
    expect(schema).toContain("`attempted_by`");
  });

  it("seeds demo shipments in 003 and has no ALTER migration files", () => {
    const demo = readFileSync("src/shared/db/migrations/003_demo_orders.sql", "utf8");
    expect(demo).toContain("order_shipments");
    const files = readdirSync("src/shared/db/migrations");
    expect(files.some((f) => /^004_/.test(f))).toBe(false);
    expect(files.some((f) => /alter/i.test(f))).toBe(false);
  });
});
