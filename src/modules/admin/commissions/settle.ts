/**
 * Mark delivered shipment commission as settled (Run 5).
 * Records debt cleared — does not move money or rewrite snapshots.
 */
import { z, ZodError } from "zod";
import { db } from "@/shared/db/client";
import { order_shipments } from "@/shared/db/schema";
import { and, eq, inArray, isNull } from "drizzle-orm";
import { can } from "@/modules/admin/permissions";
import { writeAudit, type AuditMeta } from "@/modules/admin/audit";
import { getShipmentById } from "@/modules/orders/repository";

type Actor = {
  id: number;
  role: "admin" | "manager" | "staff" | "bootstrap";
  username: string;
};

const noteSchema = z.object({
  settlementNote: z.string().trim().max(500).optional().default(""),
});

export async function markShipmentSettled(
  shipmentId: number,
  body: unknown,
  actor: Actor,
  meta?: AuditMeta,
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  if (!can(actor.role, "commissions.settle") || actor.role !== "admin") {
    return { ok: false, status: 403, error: "Forbidden." };
  }

  let parsed: z.infer<typeof noteSchema>;
  try {
    parsed = noteSchema.parse(body ?? {});
  } catch (err) {
    if (err instanceof ZodError) {
      return {
        ok: false,
        status: 400,
        error: err.issues[0]?.message ?? "Validation error.",
      };
    }
    return { ok: false, status: 400, error: "Invalid request." };
  }

  const shipment = await getShipmentById(shipmentId);
  if (!shipment) {
    return { ok: false, status: 404, error: "Shipment not found." };
  }
  if (shipment.status !== "delivered") {
    return {
      ok: false,
      status: 409,
      error: "Only delivered shipments can be settled.",
    };
  }
  if (shipment.commission_settled_at) {
    return {
      ok: false,
      status: 409,
      error: "This shipment is already settled.",
    };
  }

  const [result] = await db
    .update(order_shipments)
    .set({
      commission_settled_at: new Date(),
      commission_settled_by: actor.id,
      settlement_note: parsed.settlementNote || null,
      updated_at: new Date(),
    })
    .where(
      and(
        eq(order_shipments.id, shipmentId),
        eq(order_shipments.status, "delivered"),
        isNull(order_shipments.commission_settled_at),
      ),
    );

  if ((result as { affectedRows: number }).affectedRows === 0) {
    return {
      ok: false,
      status: 409,
      error: "This shipment is already settled.",
    };
  }

  await writeAudit({
    actorId: actor.id,
    actorRole: actor.role,
    actorUsername: actor.username,
    action: "commission.settle",
    entityType: "order_shipment",
    entityId: String(shipmentId),
    newValues: {
      settledAt: true,
      note: parsed.settlementNote || null,
      platformShare: shipment.platform_share,
    },
    status: "success",
    meta,
  });

  return { ok: true };
}

const batchSchema = z.object({
  shipmentIds: z.array(z.number().int().positive()).min(1).max(50),
  settlementNote: z.string().trim().max(500).optional().default(""),
});

export async function markShipmentsSettledBatch(
  body: unknown,
  actor: Actor,
  meta?: AuditMeta,
): Promise<
  | { ok: true; settled: number; skipped: number }
  | { ok: false; status: number; error: string }
> {
  if (!can(actor.role, "commissions.settle") || actor.role !== "admin") {
    return { ok: false, status: 403, error: "Forbidden." };
  }

  let parsed: z.infer<typeof batchSchema>;
  try {
    parsed = batchSchema.parse(body);
  } catch (err) {
    if (err instanceof ZodError) {
      return {
        ok: false,
        status: 400,
        error: err.issues[0]?.message ?? "Validation error.",
      };
    }
    return { ok: false, status: 400, error: "Invalid request." };
  }

  const ids = [...new Set(parsed.shipmentIds)];
  const existing = await db
    .select({
      id: order_shipments.id,
      status: order_shipments.status,
      settled: order_shipments.commission_settled_at,
      platform_share: order_shipments.platform_share,
    })
    .from(order_shipments)
    .where(inArray(order_shipments.id, ids));

  const eligible = existing.filter(
    (r) => r.status === "delivered" && !r.settled,
  );
  if (eligible.length === 0) {
    return { ok: true, settled: 0, skipped: ids.length };
  }

  const eligibleIds = eligible.map((r) => r.id);
  await db
    .update(order_shipments)
    .set({
      commission_settled_at: new Date(),
      commission_settled_by: actor.id,
      settlement_note: parsed.settlementNote || null,
      updated_at: new Date(),
    })
    .where(
      and(
        inArray(order_shipments.id, eligibleIds),
        eq(order_shipments.status, "delivered"),
        isNull(order_shipments.commission_settled_at),
      ),
    );

  await writeAudit({
    actorId: actor.id,
    actorRole: actor.role,
    actorUsername: actor.username,
    action: "commission.settle_batch",
    entityType: "order_shipment",
    entityId: eligibleIds.join(","),
    newValues: {
      settledCount: eligibleIds.length,
      note: parsed.settlementNote || null,
    },
    status: "success",
    meta,
  });

  return {
    ok: true,
    settled: eligibleIds.length,
    skipped: ids.length - eligibleIds.length,
  };
}
