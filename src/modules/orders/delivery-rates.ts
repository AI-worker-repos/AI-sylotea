/**
 * Per-store delivery rate repository + use cases (Run 3).
 */
import { z } from "zod";
import { db } from "@/shared/db/client";
import { store_delivery_rates, DELIVERY_ZONES } from "@/shared/db/schema";
import type { DbDeliveryZone, StoreDeliveryRate } from "@/shared/db/schema";
import { and, eq } from "drizzle-orm";
import { can } from "@/modules/admin/permissions";
import { writeAudit, type AuditMeta } from "@/modules/admin/audit";
import { getStoreById } from "@/modules/admin/repository";
import type { DeliveryZone } from "@/shared/config/delivery";

export const zoneChargeSchema = z.object({
  zone: z.enum(DELIVERY_ZONES),
  chargeBdt: z.number().int().min(0).max(100_000),
  freeDeliveryThresholdBdt: z.number().int().min(0).max(10_000_000).default(0),
});

export const setRatesSchema = z.object({
  rates: z.array(zoneChargeSchema).length(5),
});

export async function listStoreDeliveryRates(
  storeId: number,
): Promise<StoreDeliveryRate[]> {
  return db
    .select()
    .from(store_delivery_rates)
    .where(eq(store_delivery_rates.store_id, storeId));
}

export async function getStoreRateForZone(
  storeId: number,
  zone: DeliveryZone,
): Promise<StoreDeliveryRate | null> {
  const [row] = await db
    .select()
    .from(store_delivery_rates)
    .where(
      and(
        eq(store_delivery_rates.store_id, storeId),
        eq(store_delivery_rates.zone, zone as DbDeliveryZone),
      ),
    )
    .limit(1);
  return row ?? null;
}

export async function hasCompleteDeliveryRates(storeId: number): Promise<boolean> {
  const rows = await listStoreDeliveryRates(storeId);
  const zones = new Set(rows.map((r) => r.zone));
  return DELIVERY_ZONES.every((z) => zones.has(z));
}

type Actor = {
  id: number;
  role: "admin" | "manager" | "staff" | "bootstrap";
  username: string;
  storeId: number | null;
};

export async function setStoreDeliveryRates(
  storeId: number,
  input: unknown,
  actor: Actor,
  meta?: AuditMeta,
): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
  if (!can(actor.role, "delivery.manage_own")) {
    return { ok: false, error: "You cannot manage delivery rates.", status: 403 };
  }
  if (actor.role === "manager" && actor.storeId !== storeId) {
    return { ok: false, error: "You can only set rates for your own store.", status: 403 };
  }

  const store = await getStoreById(storeId);
  if (!store) return { ok: false, error: "Store not found.", status: 404 };

  const parsed = setRatesSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid rates.",
      status: 400,
    };
  }

  const zoneSet = new Set(parsed.data.rates.map((r) => r.zone));
  if (zoneSet.size !== 5 || !DELIVERY_ZONES.every((z) => zoneSet.has(z))) {
    return {
      ok: false,
      error: "Provide exactly one rate for each delivery zone.",
      status: 400,
    };
  }

  await db.transaction(async (tx) => {
    await tx
      .delete(store_delivery_rates)
      .where(eq(store_delivery_rates.store_id, storeId));
    await tx.insert(store_delivery_rates).values(
      parsed.data.rates.map((r) => ({
        store_id: storeId,
        zone: r.zone,
        charge_bdt: r.chargeBdt,
        free_delivery_threshold_bdt: r.freeDeliveryThresholdBdt,
      })),
    );
  });

  await writeAudit({
    actorId: actor.id,
    actorRole: actor.role,
    actorUsername: actor.username,
    action: "delivery.rates.set",
    entityType: "store",
    entityId: String(storeId),
    newValues: { rates: parsed.data.rates },
    status: "success",
    meta,
  });

  return { ok: true };
}
