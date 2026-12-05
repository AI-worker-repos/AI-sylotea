/**
 * Manager approves/rejects a return; records refund with commission reversal.
 */
import { z, ZodError } from "zod";
import { can } from "@/modules/admin/permissions";
import { writeAudit, type AuditMeta } from "@/modules/admin/audit";
import { computeRefundReversal } from "@/modules/returns/refund-math";
import {
  getReturnById,
  getShipmentWithOrder,
  updateReturnRow,
} from "@/modules/returns/repository";

type Actor = {
  id: number;
  role: "admin" | "manager" | "staff" | "bootstrap";
  username: string;
  storeId: number | null;
};

const decideSchema = z.object({
  decision: z.enum(["approve", "reject"]),
  approvedAmountBdt: z.number().int().positive().optional(),
  decisionNote: z.string().trim().max(2000).optional().default(""),
});

export async function decideReturn(
  returnId: number,
  body: unknown,
  actor: Actor,
  meta?: AuditMeta,
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  if (
    actor.role !== "admin" &&
    !(actor.role === "manager" && can(actor.role, "returns.manage_own"))
  ) {
    return { ok: false, status: 403, error: "Forbidden." };
  }

  let parsed: z.infer<typeof decideSchema>;
  try {
    parsed = decideSchema.parse(body);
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

  const row = await getReturnById(returnId);
  if (!row) return { ok: false, status: 404, error: "Return not found." };
  // Disputed returns are admin-only via resolveDispute.
  if (row.status !== "requested") {
    return { ok: false, status: 409, error: "This return cannot be decided now." };
  }

  const ctx = await getShipmentWithOrder(row.shipment_id);
  if (!ctx) return { ok: false, status: 404, error: "Shipment not found." };

  if (actor.role === "manager" && actor.storeId !== ctx.shipment.store_id) {
    return { ok: false, status: 404, error: "Return not found." };
  }

  if (parsed.decision === "reject") {
    await updateReturnRow(returnId, {
      status: "manager_rejected",
      decided_by: actor.id,
      decided_at: new Date(),
      decision_note: parsed.decisionNote || null,
    });
    await writeAudit({
      actorId: actor.id,
      actorRole: actor.role,
      actorUsername: actor.username,
      action: "return.reject",
      entityType: "return_request",
      entityId: String(returnId),
      newValues: { status: "manager_rejected" },
      status: "success",
      meta,
    });
    return { ok: true };
  }

  const amount = Math.min(
    parsed.approvedAmountBdt ?? row.requested_amount_bdt,
    ctx.shipment.subtotal,
    row.requested_amount_bdt,
  );
  if (amount <= 0) {
    return { ok: false, status: 400, error: "Approved amount must be positive." };
  }

  await updateReturnRow(returnId, {
    status: "manager_approved",
    approved_amount_bdt: amount,
    decided_by: actor.id,
    decided_at: new Date(),
    decision_note: parsed.decisionNote || null,
  });

  await writeAudit({
    actorId: actor.id,
    actorRole: actor.role,
    actorUsername: actor.username,
    action: "return.approve",
    entityType: "return_request",
    entityId: String(returnId),
    newValues: { status: "manager_approved", approvedAmountBdt: amount },
    status: "success",
    meta,
  });

  return { ok: true };
}

const refundSchema = z.object({
  approvedAmountBdt: z.number().int().positive().optional(),
  decisionNote: z.string().trim().max(2000).optional().default(""),
});

/** Record refund after approval — writes reversal columns; snapshot stays immutable. */
export async function recordRefund(
  returnId: number,
  body: unknown,
  actor: Actor,
  meta?: AuditMeta,
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  if (
    actor.role !== "admin" &&
    !(actor.role === "manager" && can(actor.role, "returns.manage_own"))
  ) {
    return { ok: false, status: 403, error: "Forbidden." };
  }

  let parsed: z.infer<typeof refundSchema>;
  try {
    parsed = refundSchema.parse(body ?? {});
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

  const row = await getReturnById(returnId);
  if (!row) return { ok: false, status: 404, error: "Return not found." };
  if (row.status !== "manager_approved" && row.status !== "admin_resolved") {
    return {
      ok: false,
      status: 409,
      error: "Approve the return before recording a refund.",
    };
  }

  const ctx = await getShipmentWithOrder(row.shipment_id);
  if (!ctx) return { ok: false, status: 404, error: "Shipment not found." };
  if (actor.role === "manager" && actor.storeId !== ctx.shipment.store_id) {
    return { ok: false, status: 404, error: "Return not found." };
  }

  const amount = Math.min(
    parsed.approvedAmountBdt ??
      row.approved_amount_bdt ??
      row.requested_amount_bdt,
    ctx.shipment.subtotal,
  );
  const rev = computeRefundReversal(
    amount,
    ctx.shipment.commission_rate_bps_snapshot,
  );

  await updateReturnRow(returnId, {
    status: "refunded",
    approved_amount_bdt: amount,
    platform_share_reversed: rev.platformShareReversed,
    manager_net_reversed: rev.managerNetReversed,
    refunded_at: new Date(),
    decision_note: parsed.decisionNote || row.decision_note,
  });

  await writeAudit({
    actorId: actor.id,
    actorRole: actor.role,
    actorUsername: actor.username,
    action: "return.refund",
    entityType: "return_request",
    entityId: String(returnId),
    newValues: {
      approvedAmountBdt: amount,
      platformShareReversed: rev.platformShareReversed,
      managerNetReversed: rev.managerNetReversed,
    },
    status: "success",
    meta,
  });

  return { ok: true };
}
