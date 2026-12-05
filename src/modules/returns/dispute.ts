/**
 * Open / resolve disputes on returns (admin final).
 */
import { z, ZodError } from "zod";
import { can } from "@/modules/admin/permissions";
import { writeAudit, type AuditMeta } from "@/modules/admin/audit";
import {
  getReturnById,
  getShipmentWithOrder,
  updateReturnRow,
} from "@/modules/returns/repository";
import { computeRefundReversal } from "@/modules/returns/refund-math";

type AdminActor = {
  id: number;
  role: "admin" | "manager" | "staff" | "bootstrap";
  username: string;
  storeId: number | null;
};

export async function openDispute(
  returnId: number,
  body: unknown,
  opener: {
    kind: "customer" | "manager" | "admin";
    id: number;
    username: string;
    storeId?: number | null;
  },
  meta?: AuditMeta,
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  const noteSchema = z.object({
    disputeNote: z.string().trim().min(2).max(2000),
  });
  let parsed: z.infer<typeof noteSchema>;
  try {
    parsed = noteSchema.parse(body);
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

  if (
    row.status !== "manager_rejected" &&
    row.status !== "manager_approved" &&
    row.status !== "requested"
  ) {
    return { ok: false, status: 409, error: "Cannot dispute this return." };
  }

  if (opener.kind === "customer" && row.customer_id !== opener.id) {
    return { ok: false, status: 404, error: "Return not found." };
  }
  if (opener.kind === "manager") {
    const ctx = await getShipmentWithOrder(row.shipment_id);
    if (!ctx || ctx.shipment.store_id !== opener.storeId) {
      return { ok: false, status: 404, error: "Return not found." };
    }
  }

  await updateReturnRow(returnId, {
    status: "disputed",
    dispute_opened_by: opener.kind,
    dispute_note: parsed.disputeNote,
  });

  await writeAudit({
    actorId: opener.id,
    actorRole: opener.kind,
    actorUsername: opener.username,
    action: "return.dispute",
    entityType: "return_request",
    entityId: String(returnId),
    newValues: { status: "disputed", note: parsed.disputeNote },
    status: "success",
    meta,
  });

  return { ok: true };
}

const resolveSchema = z.object({
  resolutionNote: z.string().trim().min(2).max(2000),
  refundAmountBdt: z.number().int().min(0).optional(),
  recordRefund: z.boolean().optional().default(false),
});

export async function resolveDispute(
  returnId: number,
  body: unknown,
  actor: AdminActor,
  meta?: AuditMeta,
): Promise<{ ok: true } | { ok: false; status: number; error: string }> {
  if (!can(actor.role, "returns.resolve_disputes")) {
    return { ok: false, status: 403, error: "Forbidden." };
  }

  let parsed: z.infer<typeof resolveSchema>;
  try {
    parsed = resolveSchema.parse(body);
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
  if (row.status !== "disputed" && row.status !== "requested") {
    return { ok: false, status: 409, error: "Nothing to resolve." };
  }

  const ctx = await getShipmentWithOrder(row.shipment_id);
  if (!ctx) return { ok: false, status: 404, error: "Shipment not found." };

  const refundAmount = Math.min(
    parsed.refundAmountBdt ?? 0,
    ctx.shipment.subtotal,
  );

  if (parsed.recordRefund && refundAmount > 0) {
    const rev = computeRefundReversal(
      refundAmount,
      ctx.shipment.commission_rate_bps_snapshot,
    );
    await updateReturnRow(returnId, {
      status: "refunded",
      approved_amount_bdt: refundAmount,
      platform_share_reversed: rev.platformShareReversed,
      manager_net_reversed: rev.managerNetReversed,
      refunded_at: new Date(),
      decided_by: actor.id,
      decided_at: new Date(),
      admin_resolution_note: parsed.resolutionNote,
    });
  } else {
    await updateReturnRow(returnId, {
      status: "admin_resolved",
      decided_by: actor.id,
      decided_at: new Date(),
      admin_resolution_note: parsed.resolutionNote,
      approved_amount_bdt: refundAmount > 0 ? refundAmount : row.approved_amount_bdt,
    });
  }

  await writeAudit({
    actorId: actor.id,
    actorRole: actor.role,
    actorUsername: actor.username,
    action: "return.resolve_dispute",
    entityType: "return_request",
    entityId: String(returnId),
    newValues: {
      resolutionNote: parsed.resolutionNote,
      refundAmountBdt: refundAmount,
      recordRefund: parsed.recordRefund,
    },
    status: "success",
    meta,
  });

  return { ok: true };
}
